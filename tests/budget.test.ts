import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetAmount, budgetShortfall } from "../lib/budget.ts";
import { DEFAULT_CARD } from "../lib/ratecard.ts";

const website = DEFAULT_CARD.packages.filter((p) => p.id === "website");

test("budget notes are read as rupees", () => {
  assert.equal(budgetAmount("only 10K"), 10000);
  assert.equal(budgetAmount("₹10,000"), 10000);
  assert.equal(budgetAmount("20-30k"), 30000);
  assert.equal(budgetAmount("1.5 lakh"), 150000);
  assert.equal(budgetAmount("Budget what you suggest"), null);
});

test("only a budget below the starting price is a shortfall", () => {
  assert.deepEqual(budgetShortfall("only 10K", website), { budget: 10000, from: 25000 });
  assert.equal(budgetShortfall("30k", website), null);
  assert.equal(budgetShortfall(null, website), null);
});
