import test from "node:test";
import assert from "node:assert/strict";
import { emptyLocalData, completeLocalTask, recordLocalBillPayment, recordLocalRepayment, reverseLocalRepayment } from "../src/local/localModel.ts";
import { accountBalanceSen } from "../src/finance/accountBalance.ts";

test("monthly tasks keep the original day after February", () => {
  const data = emptyLocalData();
  data.tasks.push({ id: "a", title: "Review", description: "", dueDate: "2027-01-31", priority: "normal", done: false, repeat: "monthly", anchor: "2027-01-31", index: 0 });
  completeLocalTask(data, "a", "b");
  assert.equal(data.tasks[0].done, true);
  assert.equal(data.tasks[1].dueDate, "2027-02-28");
  completeLocalTask(data, "b", "c");
  assert.equal(data.tasks[2].dueDate, "2027-03-31");
  completeLocalTask(data, "a", "duplicate");
  assert.equal(data.tasks.length, 3);
});

test("bill payments create an expense and cannot be repeated for a one-time bill", () => {
  const data = emptyLocalData();
  data.accounts.push({ id: "bank", name: "Bank", type: "bank", openingBalanceSen: 10000, archived: false });
  data.bills.push({ id: "bill", name: "Internet", amountSen: 2500, dueDate: "2027-01-10", frequency: "once", category: "Utilities", archived: false });
  const input = { billId: "bill", dueDate: "2027-01-10", accountId: "bank", amountSen: 2500, date: "2027-01-10" };
  recordLocalBillPayment(data, input, { payment: "p", transaction: "t" });
  assert.equal(data.billPayments[0].transactionId, "t");
  assert.equal(accountBalanceSen("bank", "bank", 10000, data.transactions), 7500);
  assert.throws(() => recordLocalBillPayment(data, input, { payment: "p2", transaction: "t2" }));
});

test("loan repayment reversal restores the original schedule and balance", () => {
  const data = emptyLocalData();
  data.accounts.push({ id: "bank", name: "Bank", type: "bank", openingBalanceSen: 100000, archived: false });
  const loan = { id: "loan", name: "Car", lender: null, originalPrincipalSen: 1000000, outstandingPrincipalSen: 750000, installmentSen: 58200, frequency: "monthly", nextDueDate: "2027-01-31", paymentAccountId: null, archived: false };
  const original = structuredClone(loan);
  data.loans.push(loan);
  recordLocalRepayment(data, { loanId: "loan", dueDate: "2027-01-31", accountId: "bank", amountSen: 58200, principalSen: 50000, date: "2027-01-31" }, { repayment: "r", transaction: "t" });
  assert.equal(data.loans[0].outstandingPrincipalSen, 700000);
  assert.equal(data.loans[0].nextDueDate, "2027-02-28");
  assert.equal(accountBalanceSen("bank", "bank", 100000, data.transactions), 41800);
  reverseLocalRepayment(data, "r");
  assert.deepEqual(data.loans[0], original);
  assert.equal(data.transactions.length, 0);
});
