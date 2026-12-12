import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  rankRochiCustomers,
  rankRochiProducts,
} from "@/lib/rochi/search";

const customers = [
  {
    id: "1",
    code: "042",
    name: "Panadería Rocha",
    nameNote: "Juan",
    priceListName: "Precio base",
    active: true,
  },
  {
    id: "2",
    code: "108",
    name: "Almacén Sur",
    nameNote: null,
    priceListName: null,
    active: true,
  },
];

const products = [
  {
    id: "p1",
    code: "101",
    name: "Jamón crudo",
    rubro: "Embutidos",
    basePrice: 1000,
    available: true,
  },
  {
    id: "p2",
    code: "301",
    name: "Pan francés",
    rubro: "Panadería",
    basePrice: 500,
    available: true,
  },
];

describe("rankRochiCustomers", () => {
  it("ranks code exact first", () => {
    const r = rankRochiCustomers(customers, "042");
    assert.equal(r[0]?.id, "1");
  });

  it("matches name substring", () => {
    const r = rankRochiCustomers(customers, "almacen");
    assert.equal(r[0]?.id, "2");
  });

  it("empty query → empty", () => {
    assert.deepEqual(rankRochiCustomers(customers, "  "), []);
  });
});

describe("rankRochiProducts", () => {
  it("code-first for digit queries", () => {
    const r = rankRochiProducts(products, "301");
    assert.equal(r[0]?.code, "301");
  });

  it("matches product name", () => {
    const r = rankRochiProducts(products, "jamon");
    assert.equal(r[0]?.code, "101");
  });
});
