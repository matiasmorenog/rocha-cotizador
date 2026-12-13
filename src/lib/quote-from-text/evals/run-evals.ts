/**
 * Local eval runner (no live LLM). Validates catalog mapping on sample texts.
 *
 *   npx tsx --tsconfig tsconfig.json src/lib/quote-from-text/evals/run-evals.ts
 *   npm run test:quote-from-text
 */
import assert from "node:assert/strict";
import {
  mapExtractionToQuoteLines,
  matchCustomerFromCatalog,
  toCatalogCustomer,
  toCatalogProduct,
} from "@/lib/quote-from-text/catalog-match";
import {
  EVAL_CASES,
  EVAL_CATALOG,
  EVAL_CUSTOMERS,
} from "@/lib/quote-from-text/evals/fixtures";

const catalog = EVAL_CATALOG.map((p) => toCatalogProduct({ ...p }));
const customers = EVAL_CUSTOMERS.map((c) => toCatalogCustomer({ ...c }));

let failed = 0;

for (const c of EVAL_CASES) {
  const { lines, unmatched } = mapExtractionToQuoteLines(c.extraction.items, {
    catalog,
  });
  const codes = new Set(lines.map((l) => l.code));
  const missing = c.expectCodes.filter((code) => !codes.has(code));
  const maxUnmatched = c.maxUnmatched ?? 0;

  const customer = matchCustomerFromCatalog(c.extraction, customers);
  const customerOk =
    c.expectCustomerCode == null ||
    c.expectCustomerCode === undefined ||
    customer?.code === c.expectCustomerCode;

  const ok =
    missing.length === 0 &&
    unmatched.length <= maxUnmatched &&
    customerOk;

  if (!ok) {
    failed += 1;
    console.error(`FAIL ${c.id} (${c.label})`);
    if (missing.length) console.error("  missing codes:", missing);
    if (unmatched.length > maxUnmatched) {
      console.error(
        `  unmatched ${unmatched.length} > max ${maxUnmatched}:`,
        unmatched.map((u) => u.productQuery),
      );
    }
    if (!customerOk) {
      console.error(
        `  customer expected ${c.expectCustomerCode}, got ${customer?.code ?? null}`,
      );
    }
  } else {
    console.log(
      `ok   ${c.id} — ${lines.length} line(s), ${unmatched.length} unmatched`,
    );
  }
}

assert.equal(failed, 0, `${failed} eval case(s) failed`);
console.log(`\nAll ${EVAL_CASES.length} eval cases passed.`);
