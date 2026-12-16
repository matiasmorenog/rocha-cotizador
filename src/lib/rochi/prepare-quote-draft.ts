/**
 * Reuse quote-from-text extract + catalog match for Rochi.
 * Never saves a quote — returns a proposal for UI confirmation + form preload.
 */

import { db } from "@/lib/db";
import { toArgentinaDatetimeLocal } from "@/lib/argentina-time";
import {
  effectiveDiscountPriceListId,
  getPriceListUnitPricesByProductId,
} from "@/lib/price-list-resolve";
import { unitPriceForProduct } from "@/lib/pricing";
import { getActiveProductsBase } from "@/lib/products-cache";
import {
  mapExtractionToQuoteLines,
  matchCustomerFromCatalog,
  toCatalogCustomer,
  toCatalogProduct,
} from "@/lib/quote-from-text/catalog-match";
import { extractQuoteFromText } from "@/lib/quote-from-text/extract";
import type { QuoteFromTextResponse } from "@/lib/quote-from-text/schema";

export type RochiQuoteDraftProposal = QuoteFromTextResponse & {
  /** Always true — client must confirm before prefilling the form. */
  requiresConfirmation: true;
  /** Source text used for extraction (echo for UI). */
  sourceText: string;
};

export async function prepareRochiQuoteDraft(input: {
  text: string;
  customerId?: string | null;
}): Promise<RochiQuoteDraftProposal> {
  const text = input.text.trim();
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
  const extraction = await extractQuoteFromText({
    text,
    products: catalog.map((p) => ({ code: p.code, name: p.name })),
    customers: customers.map((c) => ({ code: c.code, name: c.name })),
    todayYmd,
  });

  let lockedCustomerId = input.customerId ?? null;
  let matchedCustomer = lockedCustomerId
    ? customers.find((c) => c.id === lockedCustomerId) ?? null
    : matchCustomerFromCatalog(extraction, customers);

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

  return {
    requiresConfirmation: true,
    sourceText: text,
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
    suggestedCustomerName: matchedCustomer
      ? null
      : extraction.customerName?.trim() || null,
    deliveryDate: extraction.deliveryDate,
    notes: extraction.notes,
    parseNotes: extraction.parseNotes,
    lines,
    unmatched,
  };
}
