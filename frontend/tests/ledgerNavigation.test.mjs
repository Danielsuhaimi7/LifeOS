import test from "node:test";
import assert from "node:assert/strict";
import { dailyLedgerNet, shiftLedgerMonth } from "../src/finance/transactionSummary.ts";

test("month navigation crosses year boundaries", () => {
  assert.equal(shiftLedgerMonth("2026-12", 1), "2027-01");
  assert.equal(shiftLedgerMonth("2026-01", -1), "2025-12");
  assert.equal(shiftLedgerMonth("invalid", 1), "invalid");
});

test("daily net excludes transfers", () => {
  assert.equal(dailyLedgerNet([{ kind: "income", amountSen: 5000 }, { kind: "expense", amountSen: 2000 }, { kind: "transfer", amountSen: 9000 }]), 3000);
});
