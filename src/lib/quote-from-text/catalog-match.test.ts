import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapExtractionToQuoteLines,
  customerExtractionGroundedInText,
  matchCustomerFromCatalog,
  matchProductFromCatalog,
  matchedLineFromSuggestion,
  scoreProductMatch,
  suggestProductAlternatives,
  toCatalogCustomer,
  toCatalogProduct,
} from "@/lib/quote-from-text/catalog-match";
import type { QuoteFromTextItem } from "@/lib/quote-from-text/schema";

const catalog = [
  toCatalogProduct({
    id: "p-jamon",
    code: "101",
    name: "Jamón crudo",
    basePrice: 12000,
    allowsUnitOrder: false,
  }),
  toCatalogProduct({
    id: "p-tybo",
    code: "205",
    name: "Queso tybo",
    basePrice: 8000,
    allowsUnitOrder: false,
  }),
  toCatalogProduct({
    id: "p-pan",
    code: "301",
    name: "Pan francés",
    basePrice: 500,
    allowsUnitOrder: true,
  }),
];

const customers = [
  toCatalogCustomer({
    id: "c-1",
    code: "042",
    name: "Almacén Don Pepe",
    nameNote: null,
    priceListName: "Precio base",
    active: true,
  }),
  toCatalogCustomer({
    id: "c-2",
    code: "108",
    name: "Panadería Rocha",
    nameNote: "Sucursal Centro",
    priceListName: "Lista 10% dto",
    active: true,
  }),
];

function item(
  partial: Partial<QuoteFromTextItem> & { productQuery: string },
): QuoteFromTextItem {
  return {
    productCode: null,
    qty: null,
    orderByUnit: null,
    confidence: null,
    note: null,
    ...partial,
  };
}

describe("scoreProductMatch", () => {
  it("prefers exact code", () => {
    const p = catalog[0]!;
    assert.equal(scoreProductMatch(p, "jamon", "101"), 100);
  });
});

describe("matchProductFromCatalog", () => {
  it("matches by folded name (WhatsApp informal)", () => {
    const hit = matchProductFromCatalog(
      item({ productQuery: "jamon crudo", qty: 5 }),
      catalog,
    );
    assert.ok(hit);
    assert.equal(hit!.id, "p-jamon");
  });

  it("matches by product code", () => {
    const hit = matchProductFromCatalog(
      item({ productQuery: "tybo", productCode: "205", qty: 2 }),
      catalog,
    );
    assert.ok(hit);
    assert.equal(hit!.code, "205");
  });

  it("returns null when invent-y / unknown", () => {
    const hit = matchProductFromCatalog(
      item({ productQuery: "unicornio espacial", qty: 1 }),
      catalog,
    );
    assert.equal(hit, null);
  });
});

describe("suggestProductAlternatives", () => {
  it("returns empty when nothing close", () => {
    const alts = suggestProductAlternatives(
      item({ productQuery: "unicornio espacial", qty: 1 }),
      catalog,
    );
    assert.equal(alts.length, 0);
  });

  it("surfaces near-miss stem without auto-match", () => {
    // Informal diminutive — soft stem score only (not auto-match).
    const query = item({ productQuery: "jamoncito", qty: 2 });
    assert.equal(matchProductFromCatalog(query, catalog), null);
    const alts = suggestProductAlternatives(query, catalog);
    assert.ok(alts.length >= 1);
    assert.equal(alts[0]!.productId, "p-jamon");
    assert.ok(alts[0]!.score < 45);
  });

  it("mapExtraction attaches suggestions on unmatched", () => {
    const { unmatched } = mapExtractionToQuoteLines(
      [item({ productQuery: "jamoncito", qty: 2 })],
      { catalog },
    );
    assert.equal(unmatched.length, 1);
    assert.ok((unmatched[0]!.suggestions?.length ?? 0) >= 1);
  });

  it("matchedLineFromSuggestion keeps qty and opt-in product", () => {
    const unmatched = {
      productQuery: "jamoncito",
      productCode: null,
      qty: 3,
      orderByUnit: false,
      note: null,
      reason: "Sin coincidencia clara en catálogo",
      suggestions: [],
    };
    const line = matchedLineFromSuggestion({
      unmatched,
      suggestion: {
        productId: "p-jamon",
        code: "101",
        name: "Jamón crudo",
        score: 22,
        allowsUnitOrder: false,
      },
      unitPrice: 12000,
    });
    assert.equal(line.productId, "p-jamon");
    assert.equal(line.qty, 3);
    assert.equal(line.matchedFrom, "jamoncito");
  });
});

describe("matchCustomerFromCatalog", () => {
  it("matches by code", () => {
    const c = matchCustomerFromCatalog(
      { customerCode: "042", customerName: null },
      customers,
    );
    assert.ok(c);
    assert.equal(c!.id, "c-1");
  });

  it("matches by name substring", () => {
    const c = matchCustomerFromCatalog(
      { customerCode: null, customerName: "panaderia rocha" },
      customers,
    );
    assert.ok(c);
    assert.equal(c!.id, "c-2");
  });

  it("rejects catalog guess when code not in message", () => {
    const c = matchCustomerFromCatalog(
      { customerCode: "042", customerName: null },
      customers,
      "Buenas, necesitamos pan de campo x 20 para hoy",
    );
    assert.equal(c, null);
  });

  it("accepts code when message mentions it", () => {
    const c = matchCustomerFromCatalog(
      { customerCode: "042", customerName: null },
      customers,
      "Hola, soy el cliente 042. Quiero pan.",
    );
    assert.ok(c);
    assert.equal(c!.id, "c-1");
  });
});

describe("customerExtractionGroundedInText", () => {
  it("false when AI invents code without text evidence", () => {
    assert.equal(
      customerExtractionGroundedInText(
        { customerCode: "001", customerName: "Panadería Demo Norte" },
        "Buenas, necesitamos pan de campo y medialunas",
      ),
      false,
    );
  });

  it("true when name tokens appear in message", () => {
    assert.equal(
      customerExtractionGroundedInText(
        { customerCode: null, customerName: "Panadería Demo Norte" },
        "Pedido de Panadería Demo Norte para mañana",
      ),
      true,
    );
  });
});

describe("mapExtractionToQuoteLines", () => {
  it("maps formal email sample", () => {
    const { lines, unmatched } = mapExtractionToQuoteLines(
      [
        item({
          productQuery: "Jamón Crudo",
          productCode: "101",
          qty: 5,
          orderByUnit: false,
          confidence: 0.9,
        }),
        item({
          productQuery: "Queso Tybo",
          qty: 2,
          confidence: 0.8,
        }),
      ],
      { catalog },
    );
    assert.equal(unmatched.length, 0);
    assert.equal(lines.length, 2);
    assert.equal(lines[0]!.qty, 5);
    assert.equal(lines[1]!.productId, "p-tybo");
  });

  it("maps informal WhatsApp + unit order", () => {
    const { lines, unmatched } = mapExtractionToQuoteLines(
      [
        item({
          productQuery: "pan frances",
          qty: 20,
          orderByUnit: true,
        }),
        item({ productQuery: "algo raro xyz", qty: 1 }),
      ],
      { catalog },
    );
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.orderByUnit, true);
    assert.equal(lines[0]!.allowsUnitOrder, true);
    assert.equal(unmatched.length, 1);
    assert.match(unmatched[0]!.productQuery, /algo raro/i);
  });

  it("uses default qty when incomplete", () => {
    const { lines } = mapExtractionToQuoteLines(
      [item({ productQuery: "jamón crudo", qty: null })],
      { catalog, defaultQty: 1 },
    );
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.qty, 1);
  });

  it("applies list unit prices when provided", () => {
    const prices = new Map([["p-jamon", 9999]]);
    const { lines } = mapExtractionToQuoteLines(
      [item({ productQuery: "101", productCode: "101", qty: 1 })],
      { catalog, unitPriceByProductId: prices },
    );
    assert.equal(lines[0]!.unitPrice, 9999);
  });
});
