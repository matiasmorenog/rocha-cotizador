import { foldSearchText } from "@/lib/search-fold";
import {
  buildProductSearchIndex,
  searchProductIndex,
} from "@/lib/product-search";
import type {
  QuoteFromTextExtraction,
  QuoteFromTextItem,
  QuoteFromTextMatchedLine,
  QuoteFromTextSuggestion,
  QuoteFromTextUnmatched,
} from "@/lib/quote-from-text/schema";

/** Auto-match threshold — below this → unmatched (+ optional suggestions). */
export const CATALOG_MATCH_MIN_SCORE = 45;

/** Minimum score to surface as a suggestion (never auto-applied). */
export const CATALOG_SUGGEST_MIN_SCORE = 15;

/** Floor score for search-index hits that fail auto-match (still opt-in). */
export const CATALOG_SUGGEST_SEARCH_FLOOR = 22;

/** Max near-miss alternatives per unmatched mention. */
export const CATALOG_SUGGEST_TAKE = 3;

export type CatalogProduct = {
  id: string;
  code: string;
  name: string;
  basePrice: number;
  allowsUnitOrder: boolean;
  codeLower: string;
  nameLower: string;
};

export type CatalogCustomer = {
  id: string;
  code: string;
  name: string;
  nameNote: string | null;
  priceListName: string | null;
  active: boolean;
  codeLower: string;
  nameLower: string;
};

export function toCatalogProduct(p: {
  id: string;
  code: string;
  name: string;
  basePrice: number;
  allowsUnitOrder: boolean;
}): CatalogProduct {
  return {
    ...p,
    codeLower: foldSearchText(p.code),
    nameLower: foldSearchText(p.name),
  };
}

export function toCatalogCustomer(c: {
  id: string;
  code: string;
  name: string;
  nameNote: string | null;
  priceListName: string | null;
  active: boolean;
}): CatalogCustomer {
  return {
    ...c,
    codeLower: foldSearchText(c.code),
    nameLower: foldSearchText(
      `${c.name}${c.nameNote ? ` ${c.nameNote}` : ""}`,
    ),
  };
}

function significantTokens(folded: string): string[] {
  return folded
    .split(/[^a-z0-9ñ]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

/**
 * Score a catalog hit vs query. Higher = better.
 * Exact code > code prefix > name exact > name includes > token overlap.
 */
export function scoreProductMatch(
  product: CatalogProduct,
  query: string,
  codeHint: string | null,
): number {
  const q = foldSearchText(query.trim());
  const code = codeHint ? foldSearchText(codeHint.trim()) : "";
  if (!q && !code) return 0;

  if (code && product.codeLower === code) return 100;
  if (q && product.codeLower === q) return 95;
  if (code && product.codeLower.startsWith(code)) return 80;
  if (q && product.codeLower.startsWith(q)) return 75;
  if (q && product.nameLower === q) return 70;
  if (q && product.nameLower.includes(q)) return 55;
  if (q && q.includes(product.nameLower) && product.nameLower.length >= 4) {
    return 45;
  }

  if (q) {
    const qTokens = significantTokens(q);
    const nTokens = significantTokens(product.nameLower);
    if (qTokens.length > 0 && nTokens.length > 0) {
      let overlap = 0;
      for (const qt of qTokens) {
        if (
          nTokens.some((nt) => {
            if (nt === qt) return true;
            // Plural / stem: shorter token prefixes longer one.
            // Require len>=4 when query token is the shorter ("que"↛"queso");
            // allow len>=3 when catalog token is the shorter ("pan"→"panes").
            if (qt.length <= nt.length) {
              return qt.length >= 4 && nt.startsWith(qt);
            }
            return nt.length >= 3 && qt.startsWith(nt);
          })
        ) {
          overlap += 1;
        }
      }
      if (overlap === nTokens.length && overlap >= 1) return 52;
      if (overlap >= 2) return 50;
      if (overlap === 1 && nTokens.length === 1) return 48;
    }
  }

  if (code && product.nameLower.includes(code)) return 30;
  return 0;
}

export function matchProductFromCatalog(
  item: QuoteFromTextItem,
  catalog: readonly CatalogProduct[],
): CatalogProduct | null {
  const codeHint = item.productCode?.trim() || null;
  const query = item.productQuery.trim();
  if (!query && !codeHint) return null;

  if (codeHint) {
    const byCode = catalog.find(
      (p) => p.codeLower === foldSearchText(codeHint),
    );
    if (byCode) return byCode;
  }

  const index = buildProductSearchIndex(catalog);
  const needle = codeHint || query;
  const hits: CatalogProduct[] = [
    ...searchProductIndex(index, needle, 8),
  ];
  if (hits.length === 0 && query && codeHint) {
    hits.push(...searchProductIndex(index, query, 8));
  }

  let best: CatalogProduct | null = null;
  let bestScore = 0;
  const seen = new Set<string>();
  for (const hit of hits) {
    if (seen.has(hit.id)) continue;
    seen.add(hit.id);
    const score = scoreProductMatch(hit, query, codeHint);
    if (score > bestScore) {
      bestScore = score;
      best = hit;
    }
  }

  // Fallback: linear score over catalog when search index misses short needles.
  if (!best || bestScore < CATALOG_MATCH_MIN_SCORE) {
    for (const p of catalog) {
      const score = scoreProductMatch(p, query, codeHint);
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }

  return bestScore >= CATALOG_MATCH_MIN_SCORE ? best : null;
}

/**
 * Rank near-miss catalog products for an unmatched extraction item.
 * Never invents SKUs — only scored existing catalog rows below auto-match.
 */
/**
 * Softer score for suggestions only (never auto-match).
 * Catches stems/typos that `scoreProductMatch` leaves at 0 (e.g. "jamoncito" → "jamón").
 */
function softSuggestionScore(
  product: CatalogProduct,
  query: string,
  codeHint: string | null,
): number {
  const hard = scoreProductMatch(product, query, codeHint);
  if (hard > 0) return hard;

  const q = foldSearchText(query.trim());
  if (!q) return 0;
  const qTokens = significantTokens(q);
  const nTokens = significantTokens(product.nameLower);
  if (qTokens.length === 0 || nTokens.length === 0) return 0;

  let softHits = 0;
  for (const qt of qTokens) {
    if (
      nTokens.some((nt) => {
        if (nt === qt) return true;
        // Stem-ish: "jamoncito" starts with "jamon"
        if (qt.length >= 5 && nt.length >= 4 && qt.startsWith(nt)) return true;
        if (nt.length >= 5 && qt.length >= 4 && nt.startsWith(qt)) return true;
        return false;
      })
    ) {
      softHits += 1;
    }
  }
  if (softHits === 0) return 0;
  // Keep below auto-match threshold.
  return Math.min(40, 18 + softHits * 8);
}

export function suggestProductAlternatives(
  item: QuoteFromTextItem,
  catalog: readonly CatalogProduct[],
  take = CATALOG_SUGGEST_TAKE,
): QuoteFromTextSuggestion[] {
  const codeHint = item.productCode?.trim() || null;
  const query = item.productQuery.trim();
  if (!query && !codeHint) return [];

  const index = buildProductSearchIndex(catalog);
  const searchHitIds = new Set<string>();
  const needle = codeHint || query;
  for (const hit of searchProductIndex(index, needle, 12)) {
    searchHitIds.add(hit.id);
  }
  if (query && codeHint) {
    for (const hit of searchProductIndex(index, query, 12)) {
      searchHitIds.add(hit.id);
    }
  }

  const scored: QuoteFromTextSuggestion[] = [];
  for (const p of catalog) {
    let score = softSuggestionScore(p, query, codeHint);
    if (score >= CATALOG_MATCH_MIN_SCORE) continue;
    if (score < CATALOG_SUGGEST_MIN_SCORE && searchHitIds.has(p.id)) {
      score = Math.max(score, CATALOG_SUGGEST_SEARCH_FLOOR);
    }
    if (score < CATALOG_SUGGEST_MIN_SCORE) continue;
    scored.push({
      productId: p.id,
      code: p.code,
      name: p.name,
      score,
      allowsUnitOrder: p.allowsUnitOrder,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
  return scored.slice(0, Math.max(0, take));
}

/**
 * True when the message itself mentions the extracted code and/or name.
 * Blocks LLM hallucinations that pick a catalog customer with no text evidence.
 */
export function customerExtractionGroundedInText(
  extraction: Pick<QuoteFromTextExtraction, "customerCode" | "customerName">,
  sourceText: string,
): boolean {
  const folded = foldSearchText(sourceText);
  if (!folded) return false;
  const textTokens = new Set(
    folded
      .split(/[^a-z0-9ñ]+/i)
      .map((t) => t.trim())
      .filter(Boolean),
  );

  const code = extraction.customerCode?.trim();
  if (code) {
    const foldedCode = foldSearchText(code);
    if (foldedCode && textTokens.has(foldedCode)) return true;
  }

  const name = extraction.customerName?.trim();
  if (!name) return false;
  const needle = foldSearchText(name);
  if (!needle) return false;
  if (needle.length >= 4 && folded.includes(needle)) return true;

  const nameTokens = significantTokens(needle).filter((t) => t.length >= 4);
  if (nameTokens.length === 0) return false;
  const hit = nameTokens.filter((t) => textTokens.has(t) || folded.includes(t));
  if (nameTokens.length === 1) return hit.length === 1;
  return hit.length >= 2;
}

export function matchCustomerFromCatalog(
  extraction: Pick<QuoteFromTextExtraction, "customerCode" | "customerName">,
  customers: readonly CatalogCustomer[],
  /** When set, reject matches not evidenced in the source message. */
  sourceText?: string,
): CatalogCustomer | null {
  if (
    sourceText != null &&
    !customerExtractionGroundedInText(extraction, sourceText)
  ) {
    return null;
  }

  const code = extraction.customerCode?.trim();
  if (code) {
    const folded = foldSearchText(code);
    const byCode = customers.find((c) => c.codeLower === folded && c.active);
    if (byCode) return byCode;
  }

  const name = extraction.customerName?.trim();
  if (!name) return null;
  const needle = foldSearchText(name);
  if (!needle) return null;

  let best: CatalogCustomer | null = null;
  let bestScore = 0;
  for (const c of customers) {
    if (!c.active) continue;
    let score = 0;
    if (c.nameLower === needle) score = 90;
    else if (c.nameLower.includes(needle)) score = 60;
    else if (needle.includes(c.nameLower) && c.nameLower.length >= 4) score = 50;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return bestScore >= 50 ? best : null;
}

export type MapExtractionOptions = {
  catalog: readonly CatalogProduct[];
  /** productId → list unit price (already resolved for customer). */
  unitPriceByProductId?: ReadonlyMap<string, number>;
  /** Default qty when extraction omits qty. */
  defaultQty?: number;
};

/**
 * Map AI extraction items onto catalog + prices for form preload.
 * Unmatched items are returned separately — never invent SKUs.
 */
export function mapExtractionToQuoteLines(
  items: readonly QuoteFromTextItem[],
  opts: MapExtractionOptions,
): {
  lines: QuoteFromTextMatchedLine[];
  unmatched: QuoteFromTextUnmatched[];
} {
  const defaultQty = opts.defaultQty ?? 1;
  const lines: QuoteFromTextMatchedLine[] = [];
  const unmatched: QuoteFromTextUnmatched[] = [];
  const usedKeys = new Set<string>();

  for (const item of items) {
    const product = matchProductFromCatalog(item, opts.catalog);
    if (!product) {
      unmatched.push({
        productQuery: item.productQuery,
        productCode: item.productCode,
        qty: item.qty,
        orderByUnit: item.orderByUnit,
        note: item.note,
        reason: "Sin coincidencia clara en catálogo",
        suggestions: suggestProductAlternatives(item, opts.catalog),
      });
      continue;
    }

    const orderByUnit =
      product.allowsUnitOrder && item.orderByUnit === true;
    const key = `${product.id}:${orderByUnit ? "u" : "k"}`;
    const qty =
      item.qty != null && Number.isFinite(item.qty) && item.qty > 0
        ? item.qty
        : defaultQty;

    const listPrice = opts.unitPriceByProductId?.get(product.id);
    const unitPrice =
      listPrice != null ? listPrice : product.basePrice;

    const existing = lines.find(
      (l) => `${l.productId}:${l.orderByUnit ? "u" : "k"}` === key,
    );
    if (existing) {
      existing.qty += qty;
      continue;
    }
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    lines.push({
      productId: product.id,
      code: product.code,
      name: product.name,
      unitPrice,
      qty,
      orderByUnit,
      allowsUnitOrder: product.allowsUnitOrder,
      confidence: item.confidence,
      note: item.note,
      matchedFrom: item.productQuery,
    });
  }

  return { lines, unmatched };
}

/**
 * Promote an opt-in suggestion into a matched line shape (still no invent).
 * Caller supplies unitPrice (list or base) when known.
 */
export function matchedLineFromSuggestion(opts: {
  unmatched: QuoteFromTextUnmatched;
  suggestion: QuoteFromTextSuggestion;
  unitPrice: number;
  defaultQty?: number;
}): QuoteFromTextMatchedLine {
  const { unmatched, suggestion, unitPrice } = opts;
  const defaultQty = opts.defaultQty ?? 1;
  const qty =
    unmatched.qty != null && Number.isFinite(unmatched.qty) && unmatched.qty > 0
      ? unmatched.qty
      : defaultQty;
  const orderByUnit =
    suggestion.allowsUnitOrder && unmatched.orderByUnit === true;
  return {
    productId: suggestion.productId,
    code: suggestion.code,
    name: suggestion.name,
    unitPrice,
    qty,
    orderByUnit,
    allowsUnitOrder: suggestion.allowsUnitOrder,
    confidence: null,
    note: unmatched.note,
    matchedFrom: unmatched.productQuery,
  };
}

/** Compact catalog lines for the LLM prompt (code + name only). */
export function formatCatalogForPrompt(
  products: readonly { code: string; name: string }[],
  maxLines = 400,
): string {
  const slice = products.slice(0, maxLines);
  return slice.map((p) => `${p.code} | ${p.name}`).join("\n");
}

export function formatCustomersForPrompt(
  customers: readonly { code: string; name: string }[],
  maxLines = 200,
): string {
  const slice = customers.slice(0, maxLines);
  return slice.map((c) => `${c.code} | ${c.name}`).join("\n");
}
