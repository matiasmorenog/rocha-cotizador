/**
 * Pure ranking helpers for Rochi customer/product search tools.
 * DB fetch stays in query helpers; matching is testable here.
 */

import { foldSearchText, looksLikeCodeQuery } from "@/lib/search-fold";

export type RochiSearchCustomer = {
  id: string;
  code: string;
  name: string;
  nameNote: string | null;
  priceListName: string | null;
  active: boolean;
};

export type RochiSearchProduct = {
  id: string;
  code: string;
  name: string;
  rubro: string | null;
  basePrice: number;
  available: boolean;
};

function scoreCustomer(c: RochiSearchCustomer, needle: string): number {
  const code = foldSearchText(c.code);
  const name = foldSearchText(c.name);
  const note = foldSearchText(c.nameNote ?? "");
  if (code === needle) return 100;
  if (code.startsWith(needle)) return 90;
  if (name === needle) return 85;
  if (name.startsWith(needle)) return 75;
  if (name.includes(needle)) return 60;
  if (code.includes(needle)) return 55;
  if (note.includes(needle) && needle.length >= 3) return 40;
  return 0;
}

function scoreProduct(p: RochiSearchProduct, needle: string): number {
  const code = foldSearchText(p.code);
  const name = foldSearchText(p.name);
  const rubro = foldSearchText(p.rubro ?? "");
  const codeFirst = looksLikeCodeQuery(needle);

  if (code === needle) return 100;
  if (code.startsWith(needle)) return codeFirst ? 95 : 85;
  if (code.includes(needle)) return codeFirst ? 80 : 55;
  if (name === needle) return 85;
  if (name.startsWith(needle)) return 70;
  if (name.includes(needle)) return 60;
  if (rubro.includes(needle) && needle.length >= 3) return 35;
  return 0;
}

export function rankRochiCustomers(
  customers: readonly RochiSearchCustomer[],
  query: string,
  take = 8,
): RochiSearchCustomer[] {
  const needle = foldSearchText(query.trim());
  if (!needle) return [];
  return customers
    .map((c) => ({ c, score: scoreCustomer(c, needle) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.c.code.localeCompare(b.c.code))
    .slice(0, take)
    .map((x) => x.c);
}

export function rankRochiProducts(
  products: readonly RochiSearchProduct[],
  query: string,
  take = 8,
): RochiSearchProduct[] {
  const needle = foldSearchText(query.trim());
  if (!needle) return [];
  return products
    .map((p) => ({ p, score: scoreProduct(p, needle) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.p.code.localeCompare(b.p.code))
    .slice(0, take)
    .map((x) => x.p);
}
