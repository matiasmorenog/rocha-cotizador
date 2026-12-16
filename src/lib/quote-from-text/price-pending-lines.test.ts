import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pricePendingAiLines } from "@/lib/quote-from-text/price-pending-lines";

describe("pricePendingAiLines", () => {
  const pending = [
    {
      productId: "p-jamon",
      code: "101",
      name: "Jamón crudo",
      qty: 5,
      orderByUnit: false,
      allowsUnitOrder: false,
    },
    {
      productId: "p-tybo",
      code: "205",
      name: "Queso tybo",
      qty: 2,
      orderByUnit: false,
      allowsUnitOrder: false,
    },
  ];

  it("applies customer list prices by code (not stashed base)", () => {
    const { priced, missingCodes } = pricePendingAiLines(pending, {
      "101": 9999,
      "205": 7000,
    });
    assert.equal(missingCodes.length, 0);
    assert.equal(priced.length, 2);
    assert.equal(priced[0]!.unitPrice, 9999);
    assert.equal(priced[1]!.unitPrice, 7000);
  });

  it("does not invent prices when code missing from map", () => {
    const { priced, missingCodes } = pricePendingAiLines(pending, {
      "101": 9999,
    });
    assert.equal(priced.length, 1);
    assert.deepEqual(missingCodes, ["205"]);
    assert.equal(priced[0]!.code, "101");
  });

  it("ignores non-finite prices", () => {
    const { priced, missingCodes } = pricePendingAiLines(pending, {
      "101": Number.NaN,
      "205": 7000,
    });
    assert.deepEqual(missingCodes, ["101"]);
    assert.equal(priced[0]!.unitPrice, 7000);
  });
});
