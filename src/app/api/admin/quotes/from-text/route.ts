import { NextRequest, NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { toArgentinaDatetimeLocal } from "@/lib/argentina-time";
import {
  effectiveDiscountPriceListId,
  getPriceListUnitPricesByProductId,
} from "@/lib/price-list-resolve";
import { unitPriceForProduct } from "@/lib/pricing";
import { getActiveProductsBase } from "@/lib/products-cache";
import {
  isQuoteFromTextEnabled,
  QUOTE_FROM_TEXT_MAX_CHARS,
} from "@/lib/quote-from-text/flag";
import { takeQuoteFromTextRateLimit } from "@/lib/quote-from-text/rate-limit";
import {
  customerExtractionGroundedInText,
  mapExtractionToQuoteLines,
  matchCustomerFromCatalog,
  toCatalogCustomer,
  toCatalogProduct,
} from "@/lib/quote-from-text/catalog-match";
import { extractQuoteFromText } from "@/lib/quote-from-text/extract";
import {
  quoteFromTextRequestSchema,
  type QuoteFromTextResponse,
} from "@/lib/quote-from-text/schema";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!isQuoteFromTextEnabled()) {
    return NextResponse.json(
      { error: "Cotización desde texto deshabilitada" },
      { status: 403 },
    );
  }

  const session = await requireStaffApi("quotes");
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const limited = takeQuoteFromTextRateLimit(`quote-from-text:${session.user.id}`);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes. Probá de nuevo en unos minutos." },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  // Local / non-Vercel: need AI_GATEWAY_API_KEY. On Vercel, OIDC can auth the gateway.
  if (
    !process.env.AI_GATEWAY_API_KEY?.trim() &&
    process.env.VERCEL !== "1"
  ) {
    return NextResponse.json(
      {
        error:
          "AI Gateway no configurado. Agregá AI_GATEWAY_API_KEY (local o Preview/Development).",
      },
      { status: 503 },
    );
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = quoteFromTextRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const text = parsed.data.text.trim();
  if (!text) {
    return NextResponse.json({ error: "Mensaje vacío" }, { status: 400 });
  }
  if (text.length > QUOTE_FROM_TEXT_MAX_CHARS) {
    return NextResponse.json(
      {
        error: `El mensaje supera el máximo de ${QUOTE_FROM_TEXT_MAX_CHARS} caracteres`,
      },
      { status: 413 },
    );
  }

  const productsBase = await getActiveProductsBase();
  const catalog = productsBase.map((p) =>
    toCatalogProduct({
      id: p.id,
      code: p.code,
      name: p.name,
      basePrice: p.basePrice,
      allowsUnitOrder: p.allowsUnitOrder,
    }),
  );

  const customerRows = await db.customer.findMany({
    where: { active: true },
    orderBy: { code: "asc" },
    take: 250,
    select: {
      id: true,
      code: true,
      name: true,
      nameNote: true,
      active: true,
      priceListId: true,
      priceList: { select: { name: true } },
    },
  });
  const customers = customerRows.map((c) =>
    toCatalogCustomer({
      id: c.id,
      code: c.code,
      name: c.name,
      nameNote: c.nameNote,
      priceListName: c.priceList?.name ?? null,
      active: c.active,
    }),
  );

  const todayYmd = toArgentinaDatetimeLocal(new Date()).slice(0, 10);

  let extraction;
  try {
    extraction = await extractQuoteFromText({
      text,
      products: catalog.map((p) => ({ code: p.code, name: p.name })),
      customers: customers.map((c) => ({ code: c.code, name: c.name })),
      todayYmd,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al interpretar el mensaje";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  let lockedCustomerId = parsed.data.customerId ?? null;
  let matchedCustomer = lockedCustomerId
    ? customers.find((c) => c.id === lockedCustomerId) ?? null
    : matchCustomerFromCatalog(extraction, customers, text);

  if (lockedCustomerId && !matchedCustomer) {
    const row = await db.customer.findUnique({
      where: { id: lockedCustomerId },
      select: {
        id: true,
        code: true,
        name: true,
        nameNote: true,
        active: true,
        priceList: { select: { name: true } },
      },
    });
    if (row?.active) {
      matchedCustomer = toCatalogCustomer({
        id: row.id,
        code: row.code,
        name: row.name,
        nameNote: row.nameNote,
        priceListName: row.priceList?.name ?? null,
        active: row.active,
      });
    } else {
      lockedCustomerId = null;
    }
  }

  const unitPriceByProductId = new Map<string, number>();
  if (matchedCustomer) {
    const full = await db.customer.findUnique({
      where: { id: matchedCustomer.id },
      select: { priceListId: true },
    });
    const discountListId = await effectiveDiscountPriceListId(
      full?.priceListId,
    );
    const listPrices = discountListId
      ? await getPriceListUnitPricesByProductId(discountListId)
      : null;
    for (const p of catalog) {
      const list = listPrices?.get(p.id) ?? null;
      unitPriceByProductId.set(
        p.id,
        Number(unitPriceForProduct(p.basePrice, list)),
      );
    }
  }

  const { lines, unmatched } = mapExtractionToQuoteLines(extraction.items, {
    catalog,
    unitPriceByProductId:
      unitPriceByProductId.size > 0 ? unitPriceByProductId : undefined,
  });

  const body: QuoteFromTextResponse = {
    customer: matchedCustomer
      ? {
          id: matchedCustomer.id,
          code: matchedCustomer.code,
          name: matchedCustomer.name,
          nameNote: matchedCustomer.nameNote,
          priceListName: matchedCustomer.priceListName,
          active: matchedCustomer.active,
        }
      : null,
    suggestedCustomerName:
      matchedCustomer ||
      !extraction.customerName?.trim() ||
      !customerExtractionGroundedInText(
        {
          customerCode: null,
          customerName: extraction.customerName,
        },
        text,
      )
        ? null
        : extraction.customerName.trim(),
    deliveryDate: extraction.deliveryDate,
    notes: extraction.notes,
    parseNotes: extraction.parseNotes,
    lines,
    unmatched,
  };

  return NextResponse.json(body, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
