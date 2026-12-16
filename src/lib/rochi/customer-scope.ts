/**
 * Rochi (customer side) — every read is scoped to the logged-in customer.
 *
 * Rules (enforced here, not by the prompt):
 * - customerId always comes from the session, never from model input.
 * - Prices are the customer's own list price; basePrice and other lists never leave the server.
 * - No other customers (not even names) reach the model or the client.
 * - No admin-only fields (nameNote, notes, price list names, reports).
 */

import { db } from "@/lib/db";
import { toArgentinaDatetimeLocal } from "@/lib/argentina-time";
import { getEnabledModulesForCustomer } from "@/lib/customer-modules";
import { normalizeCustomerModules } from "@/lib/customer-modules-normalize";
import { getCustomerRemitos } from "@/lib/customer-remitos-data";
import { resolveUnitPricesForList } from "@/lib/price-list-resolve";
import { getActiveProductsBase } from "@/lib/products-cache";
import {
  mapExtractionToQuoteLines,
  toCatalogProduct,
} from "@/lib/quote-from-text/catalog-match";
import { extractQuoteFromText } from "@/lib/quote-from-text/extract";
import type { RochiQuoteDraftProposal } from "@/lib/rochi/prepare-quote-draft";
import { rankRochiProducts } from "@/lib/rochi/search";
import type { CustomerModuleSession } from "@/types/auth";

export type RochiCustomerContext = {
  customerId: string;
  code: string;
  name: string;
  priceListId: string | null;
  modules: CustomerModuleSession[];
};

/** Fresh from DB (JWT may be stale). Null when the customer is gone or disabled. */
export async function loadRochiCustomerContext(
  customerId: string,
): Promise<RochiCustomerContext | null> {
  const row = await db.customer.findUnique({
    where: { id: customerId },
    select: { id: true, code: true, name: true, active: true, priceListId: true },
  });
  if (!row?.active) return null;
  const modules = normalizeCustomerModules(
    await getEnabledModulesForCustomer(row.id),
  );
  return {
    customerId: row.id,
    code: row.code,
    name: row.name,
    priceListId: row.priceListId,
    modules,
  };
}

/** Catalog row as this customer sees it — price already resolved for their list. */
export type RochiCustomerProduct = {
  id: string;
  code: string;
  name: string;
  rubro: string | null;
  unitPrice: number;
  allowsUnitOrder: boolean;
};

/** Same products the customer's Cotizar catalog shows, priced with their list. */
export async function getRochiCustomerCatalog(
  priceListId: string | null,
): Promise<RochiCustomerProduct[]> {
  const products = await getActiveProductsBase();
  const prices = await resolveUnitPricesForList(
    products.map((p) => ({ id: p.id, code: p.code, basePrice: p.basePrice })),
    priceListId,
  );
  return products.flatMap((p) => {
    const unitPrice = prices[p.code];
    if (unitPrice == null || !Number.isFinite(unitPrice)) return [];
    return [
      {
        id: p.id,
        code: p.code,
        name: p.name,
        rubro: p.rubro,
        unitPrice,
        allowsUnitOrder: p.allowsUnitOrder,
      },
    ];
  });
}

export async function searchRochiCustomerProducts(
  ctx: RochiCustomerContext,
  query: string,
  take = 8,
) {
  const catalog = await getRochiCustomerCatalog(ctx.priceListId);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  // rankRochiProducts only scores code/name; feed it the customer's price.
  const ranked = rankRochiProducts(
    catalog.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      rubro: p.rubro,
      basePrice: p.unitPrice,
      available: true,
    })),
    query,
    take,
  );
  return ranked.flatMap((r) => {
    const p = byId.get(r.id);
    if (!p) return [];
    return [
      {
        code: p.code,
        name: p.name,
        rubro: p.rubro,
        unitPrice: p.unitPrice,
        /** True when it can be ordered by units (price set after weighing). */
        orderByUnitAllowed: p.allowsUnitOrder,
      },
    ];
  });
}

/**
 * Text/photo order → draft for the logged-in customer only.
 * No customer list goes to the extractor; catalog prices are the customer's.
 */
export async function prepareRochiCustomerQuoteDraft(
  ctx: RochiCustomerContext,
  text: string,
): Promise<RochiQuoteDraftProposal> {
  const sourceText = text.trim();
  const rows = await getRochiCustomerCatalog(ctx.priceListId);
  // basePrice slot carries the customer's price so no fallback can leak the base list.
  const catalog = rows.map((p) =>
    toCatalogProduct({
      id: p.id,
      code: p.code,
      name: p.name,
      basePrice: p.unitPrice,
      allowsUnitOrder: p.allowsUnitOrder,
    }),
  );

  const extraction = await extractQuoteFromText({
    text: sourceText,
    products: catalog.map((p) => ({ code: p.code, name: p.name })),
    todayYmd: toArgentinaDatetimeLocal(new Date()).slice(0, 10),
  });

  const { lines, unmatched } = mapExtractionToQuoteLines(extraction.items, {
    catalog,
    unitPriceByProductId: new Map(rows.map((p) => [p.id, p.unitPrice])),
  });

  return {
    requiresConfirmation: true,
    sourceText,
    customer: {
      id: ctx.customerId,
      code: ctx.code,
      name: ctx.name,
      nameNote: null,
      priceListName: null,
      active: true,
    },
    suggestedCustomerName: null,
    deliveryDate: extraction.deliveryDate,
    notes: extraction.notes,
    parseNotes: extraction.parseNotes,
    lines,
    unmatched,
  };
}

/** The customer's own remitos (latest first), optionally by number. */
export async function getRochiCustomerRemitos(
  ctx: RochiCustomerContext,
  opts: { number?: string | null; take?: number },
) {
  const rows = await getCustomerRemitos(ctx.customerId, {
    search: opts.number?.trim() || undefined,
    limit: opts.take ?? 5,
  });
  return rows.map((r) => ({
    number: r.number,
    status: r.status,
    total: r.total,
    createdAt: r.createdAt,
    deliveryDate: r.deliveryDate,
  }));
}
