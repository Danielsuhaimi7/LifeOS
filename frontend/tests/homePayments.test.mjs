import test from "node:test";
import assert from "node:assert/strict";
import { upcomingHomePayments } from "../src/dashboard/homePaymentModel.ts";

const bill = { id: "b", name: "Internet", amountSen: 9900, dueDate: "2026-12-20", frequency: "monthly", archived: false };
const loan = { id: "l", name: "Car", installmentSen: 50000, nextDueDate: "2026-12-23", outstandingPrincipalSen: 100000, archived: false };

test("home payments include overdue and upcoming items, sorted by date", () => {
  assert.deepEqual(upcomingHomePayments([bill], [], [loan], "2026-12-20").map((item) => item.id), ["bill-b", "loan-l"]);
  assert.deepEqual(upcomingHomePayments([bill], [{ billId: "b", dueDate: "2026-12-20" }], [loan], "2026-12-21").map((item) => item.id), ["loan-l"]);
});

test("home payments omit archived, paid off and distant entries", () => {
  assert.deepEqual(upcomingHomePayments([{ ...bill, archived: true }], [], [{ ...loan, outstandingPrincipalSen: 0 }], "2026-12-20"), []);
  assert.deepEqual(upcomingHomePayments([], [], [{ ...loan, nextDueDate: "2026-12-28" }], "2026-12-20"), []);
  assert.deepEqual(upcomingHomePayments([], [], [loan], "invalid"), []);
});
