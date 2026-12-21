import test from "node:test";
import assert from "node:assert/strict";
import { transactionsToCsv } from "../src/finance/transactionExport.ts";

const entry = {
  id: "t", kind: "transfer", amountSen: 1250, date: "2027-01-05",
  account: "Bank", destination: "Savings", category: "", memo: 'Lunch, "today"\nsecond line', linked: false,
};

test("exports transaction fields, decimal MYR and quoted multiline text", () => {
  const csv = transactionsToCsv([entry]);
  assert.match(csv, /"Amount \(MYR\)"/);
  assert.ok(csv.includes('"2027-01-05","transfer",12.50,"Bank","Savings","","Lunch, ""today""\nsecond line","No"'));
  assert.ok(csv.endsWith("\r\n"));
});

test("preserves spreadsheet text cells and supports an empty export", () => {
  const csv = transactionsToCsv([{ ...entry, account: "=example", memo: "  +example" }]);
  assert.ok(csv.includes('"\'=example"'));
  assert.ok(csv.includes('"\'  +example"'));
  assert.equal(transactionsToCsv([]).split("\r\n").length, 2);
});
