import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rochiQueryIntentSchema } from "@/lib/rochi/query-data";

describe("rochiQueryIntentSchema price/terms intents", () => {
  it("parses product_price", () => {
    const parsed = rochiQueryIntentSchema.parse({
      intent: "product_price",
      productQuery: "jamon crudo",
      customerQuery: "042",
    });
    assert.equal(parsed.intent, "product_price");
    if (parsed.intent === "product_price") {
      assert.equal(parsed.productQuery, "jamon crudo");
      assert.equal(parsed.customerQuery, "042");
    }
  });

  it("parses customer_terms", () => {
    const parsed = rochiQueryIntentSchema.parse({
      intent: "customer_terms",
      customerQuery: "Panadería Rocha",
    });
    assert.equal(parsed.intent, "customer_terms");
  });

  it("parses order_cutoff", () => {
    const parsed = rochiQueryIntentSchema.parse({ intent: "order_cutoff" });
    assert.equal(parsed.intent, "order_cutoff");
  });
});
