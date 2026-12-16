import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { splitRochiBold } from "@/lib/rochi/inline-bold";

describe("splitRochiBold", () => {
  it("splits bold spans", () => {
    assert.deepEqual(splitRochiBold("- **Pago:** 30 días"), [
      { text: "- ", bold: false },
      { text: "Pago:", bold: true },
      { text: " 30 días", bold: false },
    ]);
  });

  it("leaves plain text and unmatched asterisks alone", () => {
    assert.deepEqual(splitRochiBold("hola"), [{ text: "hola", bold: false }]);
    assert.deepEqual(splitRochiBold("2 * 3 **x"), [
      { text: "2 * 3 **x", bold: false },
    ]);
  });
});
