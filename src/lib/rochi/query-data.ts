/**
 * Safe, scoped read-only queries for Rochi Q&A.
 * Never accepts raw SQL — only a fixed intent enum.
 */

import { db } from "@/lib/db";
import {
  argentinaTodayYmd,
  parseArgentinaDateOnlyStart,
  parseArgentinaDateOnlyEndExclusive,
} from "@/lib/argentina-time";
import {
  getAdminClientesPageData,
  type AdminCustomerTableRow,
} from "@/lib/admin-customers-data";
import { getCachedUnitPricesForCatalog } from "@/lib/price-list-resolve";
import {
  getActiveProductsBase,
  getProductsCatalogVersion,
} from "@/lib/products-cache";
import { quoteStatusLabel } from "@/lib/quote-status";
import { foldSearchText } from "@/lib/search-fold";
import { rankRochiProducts } from "@/lib/rochi/search";
import { z } from "zod";

/** Active customer row from admin clientes cache (customers + price-lists tags). */
type RochiCachedCustomer = AdminCustomerTableRow & {
  /** True when assigned list is missing or isBase. */
  usesBasePrice: boolean;
};

export const rochiQueryIntentSchema = z.discriminatedUnion("intent", [
  z.object({
    intent: z.literal("quotes_count"),
    /** Inclusive YYYY-MM-DD start (Argentina). Default: start of this week. */
    fromYmd: z.string().nullable(),
    /** Inclusive YYYY-MM-DD end (Argentina). Default: today. */
    toYmd: z.string().nullable(),
    status: z
      .enum(["DRAFT", "SUBMITTED", "CONFIRMED", "ANY"])
      .nullable()
      .default("ANY"),
  }),
  z.object({
    intent: z.literal("customer_last_quote"),
    customerQuery: z.string().min(1),
  }),
  z.object({
    intent: z.literal("quote_by_number"),
    number: z.string().min(1),
  }),
  z.object({
    intent: z.literal("quotes_by_status"),
    fromYmd: z.string().nullable(),
    toYmd: z.string().nullable(),
  }),
  /** List unit price for a product (optional customer for their price list). */
  z.object({
    intent: z.literal("product_price"),
    productQuery: z.string().min(1),
    customerQuery: z.string().nullable(),
  }),
  /** Payment/delivery terms + list name for a customer. */
  z.object({
    intent: z.literal("customer_terms"),
    customerQuery: z.string().min(1),
  }),
  /** Global order cutoff hour (Argentina). */
  z.object({
    intent: z.literal("order_cutoff"),
  }),
]);

export type RochiQueryIntent = z.infer<typeof rochiQueryIntentSchema>;

function mondayOfWeekYmd(todayYmd: string): string {
  const [y, m, d] = todayYmd.split("-").map(Number);
  const utc = new Date(Date.UTC(y!, m! - 1, d!));
  // Argentina weekday: getDay in UTC for that calendar day is fine for YMD math.
  const dow = utc.getUTCDay(); // 0=Sun
  const delta = dow === 0 ? -6 : 1 - dow;
  utc.setUTCDate(utc.getUTCDate() + delta);
  return utc.toISOString().slice(0, 10);
}

function rangeFromIntent(
  fromYmd: string | null,
  toYmd: string | null,
): { from: Date; toExclusive: Date; fromYmd: string; toYmd: string } {
  const today = argentinaTodayYmd();
  const from = fromYmd?.trim() || mondayOfWeekYmd(today);
  const to = toYmd?.trim() || today;
  const fromDate = parseArgentinaDateOnlyStart(from);
  const toExclusive = parseArgentinaDateOnlyEndExclusive(to);
  if (!fromDate || !toExclusive) {
    throw new Error(`Rango de fechas inválido: ${from} … ${to}`);
  }
  return {
    from: fromDate,
    toExclusive,
    fromYmd: from,
    toYmd: to,
  };
}

async function findCustomerByQuery(
  customerQuery: string,
): Promise<RochiCachedCustomer | null> {
  const needle = foldSearchText(customerQuery.trim());
  if (!needle) return null;

  // Prefer admin clientes page cache (tagged customers + price-lists) over live findMany.
  const { customers, priceLists } = await getAdminClientesPageData();
  const isBaseByListId = new Map(
    priceLists.map((l) => [l.id, Boolean(l.isBase)] as const),
  );

  let best: AdminCustomerTableRow | null = null;
  let bestScore = 0;
  for (const c of customers) {
    if (!c.active) continue;
    const code = foldSearchText(c.code);
    const name = foldSearchText(c.name);
    let score = 0;
    if (code === needle) score = 100;
    else if (code.startsWith(needle)) score = 90;
    else if (name === needle) score = 85;
    else if (name.includes(needle)) score = 60;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (!best || bestScore < 50) return null;

  const usesBasePrice =
    !best.priceListId || isBaseByListId.get(best.priceListId) === true;
  return { ...best, usesBasePrice };
}

/**
 * Execute a scoped read-only intent. Returns JSON-serializable facts for the model.
 */
export async function runRochiQuery(
  intent: RochiQueryIntent,
): Promise<Record<string, unknown>> {
  switch (intent.intent) {
    case "quotes_count": {
      const range = rangeFromIntent(intent.fromYmd, intent.toYmd);
      const status =
        intent.status && intent.status !== "ANY" ? intent.status : undefined;
      const count = await db.quote.count({
        where: {
          createdAt: { gte: range.from, lt: range.toExclusive },
          ...(status ? { status } : {}),
        },
      });
      return {
        intent: "quotes_count",
        fromYmd: range.fromYmd,
        toYmd: range.toYmd,
        status: status ?? "ANY",
        count,
      };
    }
    case "customer_last_quote": {
      const customer = await findCustomerByQuery(intent.customerQuery);
      if (!customer) {
        return {
          intent: "customer_last_quote",
          error: `No encontré cliente para "${intent.customerQuery}"`,
        };
      }
      const quote = await db.quote.findFirst({
        where: { customerId: customer.id },
        orderBy: { createdAt: "desc" },
        select: {
          number: true,
          status: true,
          total: true,
          createdAt: true,
          deliveryDate: true,
          notes: true,
        },
      });
      if (!quote) {
        return {
          intent: "customer_last_quote",
          customer: {
            code: customer.code,
            name: customer.name,
          },
          quote: null,
        };
      }
      return {
        intent: "customer_last_quote",
        customer: {
          code: customer.code,
          name: customer.name,
          nameNote: customer.nameNote,
        },
        quote: {
          number: quote.number,
          status: quote.status,
          statusLabel: quoteStatusLabel(quote.status),
          total: Number(quote.total),
          createdAt: quote.createdAt.toISOString(),
          deliveryDate: quote.deliveryDate
            ? quote.deliveryDate.toISOString().slice(0, 10)
            : null,
          notes: quote.notes,
        },
      };
    }
    case "quote_by_number": {
      const number = intent.number.trim();
      const quote = await db.quote.findUnique({
        where: { number },
        select: {
          number: true,
          status: true,
          total: true,
          subtotal: true,
          createdAt: true,
          deliveryDate: true,
          notes: true,
          customer: {
            select: { code: true, name: true, nameNote: true },
          },
          items: {
            select: {
              productCode: true,
              productName: true,
              qty: true,
              orderByUnit: true,
              unitPrice: true,
              lineTotal: true,
            },
            take: 40,
          },
        },
      });
      if (!quote) {
        return {
          intent: "quote_by_number",
          error: `No hay cotización ${number}`,
        };
      }
      return {
        intent: "quote_by_number",
        quote: {
          number: quote.number,
          status: quote.status,
          statusLabel: quoteStatusLabel(quote.status),
          total: Number(quote.total),
          subtotal: Number(quote.subtotal),
          createdAt: quote.createdAt.toISOString(),
          deliveryDate: quote.deliveryDate
            ? quote.deliveryDate.toISOString().slice(0, 10)
            : null,
          notes: quote.notes,
          customer: quote.customer,
          items: quote.items.map((it) => ({
            productCode: it.productCode,
            productName: it.productName,
            qty: Number(it.qty),
            orderByUnit: it.orderByUnit,
            unitPrice: Number(it.unitPrice),
            lineTotal: Number(it.lineTotal),
          })),
        },
      };
    }
    case "quotes_by_status": {
      const range = rangeFromIntent(intent.fromYmd, intent.toYmd);
      const groups = await db.quote.groupBy({
        by: ["status"],
        where: {
          createdAt: { gte: range.from, lt: range.toExclusive },
        },
        _count: { _all: true },
      });
      return {
        intent: "quotes_by_status",
        fromYmd: range.fromYmd,
        toYmd: range.toYmd,
        counts: groups.map((g) => ({
          status: g.status,
          statusLabel: quoteStatusLabel(g.status),
          count: g._count._all,
        })),
      };
    }
    case "product_price": {
      // Products: getActiveProductsBase (CACHE_TAGS.products).
      const products = await getActiveProductsBase();
      const ranked = rankRochiProducts(
        products.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          rubro: p.rubro,
          basePrice: Number(p.basePrice),
          available: true,
        })),
        intent.productQuery,
        5,
      );
      if (ranked.length === 0) {
        return {
          intent: "product_price",
          error: `No encontré producto para "${intent.productQuery}"`,
        };
      }
      const top = ranked[0]!;
      const productRow = products.find((p) => p.id === top.id);
      if (!productRow) {
        return {
          intent: "product_price",
          error: `No encontré producto para "${intent.productQuery}"`,
        };
      }

      // Customer resolve: admin clientes cache (customers + price-lists tags).
      let customer: RochiCachedCustomer | null = null;
      if (intent.customerQuery?.trim()) {
        customer = await findCustomerByQuery(intent.customerQuery);
        if (!customer) {
          return {
            intent: "product_price",
            error: `No encontré cliente para "${intent.customerQuery}"`,
            productHint: { code: top.code, name: top.name },
          };
        }
      }

      // Prices: same helper as GET /api/products/catalog (products + price-lists tags).
      const priceListId = customer?.priceListId ?? null;
      const stamp = await getProductsCatalogVersion();
      const unitPrices = await getCachedUnitPricesForCatalog(
        priceListId,
        stamp,
      );
      const unitPrice = unitPrices[productRow.code];
      if (unitPrice == null || !Number.isFinite(unitPrice)) {
        return {
          intent: "product_price",
          error: `Sin precio para ${productRow.code}`,
          productHint: { code: productRow.code, name: productRow.name },
        };
      }

      const usesBase = !customer || customer.usesBasePrice;
      return {
        intent: "product_price",
        product: {
          code: productRow.code,
          name: productRow.name,
          rubro: productRow.rubro,
        },
        customer: customer
          ? {
              code: customer.code,
              name: customer.name,
              priceListName: customer.priceListName ?? "Precio base",
            }
          : null,
        unitPrice,
        priceSource: usesBase ? "base" : "customer_list",
        alternatives: ranked.slice(1).map((p) => ({
          code: p.code,
          name: p.name,
        })),
      };
    }
    case "customer_terms": {
      // Customer resolve: admin clientes cache (includes terms fields).
      const customer = await findCustomerByQuery(intent.customerQuery);
      if (!customer) {
        return {
          intent: "customer_terms",
          error: `No encontré cliente para "${intent.customerQuery}"`,
        };
      }
      // Cutoff still live singleton (no dedicated cache helper today).
      const settings = await db.businessSettings.findUnique({
        where: { id: 1 },
        select: { orderCutoffHourAr: true },
      });
      return {
        intent: "customer_terms",
        customer: {
          code: customer.code,
          name: customer.name,
          nameNote: customer.nameNote,
          priceListName: customer.priceListName ?? "Precio base",
          paymentTerms: customer.paymentTerms,
          deliveryHours: customer.deliveryHours,
          notes: customer.notes,
        },
        orderCutoffHourAr: settings?.orderCutoffHourAr ?? null,
      };
    }
    case "order_cutoff": {
      const settings = await db.businessSettings.findUnique({
        where: { id: 1 },
        select: { orderCutoffHourAr: true, whatsappNotifyPhone: true },
      });
      return {
        intent: "order_cutoff",
        orderCutoffHourAr: settings?.orderCutoffHourAr ?? 16,
        timezone: "America/Argentina/Buenos_Aires",
        note: "Antes del corte → entrega mínima día siguiente (regla de negocio).",
      };
    }
    default: {
      const _exhaustive: never = intent;
      return { error: `Intent no soportado: ${JSON.stringify(_exhaustive)}` };
    }
  }
}
