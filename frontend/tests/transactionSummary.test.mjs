import test from "node:test";
import assert from "node:assert/strict";
import { summarizeTransactions } from "../src/finance/transactionSummary.ts";

const entry = (id, kind, amountSen, date, category = "") => ({ id, kind, amountSen, date, category, account: "Bank", memo: "", linked: false });
const entries = [
  entry("1", "expense", 1200, "2026-12-19", "Food"),
  entry("2", "expense", 800, "2026-12-19", "Food"),
  entry("3", "expense", 500, "2026-12-18"),
  entry("4", "income", 10000, "2026-12-01", "Salary"),
  entry("5", "transfer", 3000, "2026-12-20"),
  entry("6", "expense", 900, "2026-11-30", "Food"),
];

test("summarizes the selected month without counting transfers", () => {
  const summary = summarizeTransactions(entries, "2026-12", "all");
  assert.equal(summary.income, 10000);
  assert.equal(summary.expense, 2500);
  assert.equal(summary.net, 7500);
  assert.deepEqual(summary.breakdown, [{ name: "Food", amountSen: 2000 }, { name: "Uncategorized", amountSen: 500 }]);
  assert.equal(summary.days[0][0], "2026-12-20");
});

test("type filter changes the list while keeping monthly totals", () => {
  const summary = summarizeTransactions(entries, "2026-12", "expense");
  assert.equal(summary.expense, 2500);
  assert.equal(summary.days.flatMap(([, items]) => items).length, 3);
  assert.ok(summary.days.flatMap(([, items]) => items).every((item) => item.kind === "expense"));
});
