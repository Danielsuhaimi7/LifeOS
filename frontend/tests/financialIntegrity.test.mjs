import test from "node:test";
import assert from "node:assert/strict";
import { accountBalanceSen } from "../src/finance/accountBalance.ts";
import { calculateNetWorth } from "../src/finance/netWorthModel.ts";
import { buildFinancialReport } from "../src/finance/financialReportModel.ts";
import { summarizeTransactions } from "../src/finance/transactionSummary.ts";
import { emptyLocalData, recordLocalBillPayment, recordLocalRepayment, reverseLocalRepayment } from "../src/local/localModel.ts";
import { validateLocalData } from "../src/backup/backupModel.ts";

function workspace() {
  const data = emptyLocalData();
  data.accounts.push(
    { id: "bank", name: "Bank", type: "bank", openingBalanceSen: 100000, archived: false },
    { id: "card", name: "Card", type: "creditCard", openingBalanceSen: 10000, archived: false },
  );
  return data;
}
function loan() {
  return { id: "loan", name: "Car", lender: null, originalPrincipalSen: 100000, outstandingPrincipalSen: 100000,
    installmentSen: 12000, frequency: "monthly", nextDueDate: "2027-01-31", paymentAccountId: "bank", archived: false };
}

test("transfers conserve net worth across assets and credit cards", () => {
  const data = workspace();
  const before = calculateNetWorth(data.accounts, [], [], []).netWorthSen;
  for (let i = 1; i <= 100; i++) {
    const amountSen = i * 17;
    data.transactions.push({ id: "t" + i, kind: "transfer", amountSen, accountId: i % 2 ? "bank" : "card",
      toAccountId: i % 2 ? "card" : "bank", date: "2027-01-01", category: "", memo: "" });
    assert.equal(calculateNetWorth(data.accounts, data.transactions, [], []).netWorthSen, before);
  }
});

test("recurring bill submissions cannot pay the next occurrence accidentally", () => {
  const data = workspace();
  data.bills.push({ id: "bill", name: "Internet", amountSen: 2500, dueDate: "2027-01-31", frequency: "monthly", category: "Utilities", archived: false });
  const input = { billId: "bill", dueDate: "2027-01-31", accountId: "bank", amountSen: 2500, date: "2027-01-31" };
  recordLocalBillPayment(data, input, { payment: "p1", transaction: "t1" });
  const snapshot = structuredClone(data);
  assert.throws(() => recordLocalBillPayment(data, input, { payment: "p2", transaction: "t2" }), /already paid|schedule changed/);
  assert.deepEqual(data, snapshot);
  assert.equal(accountBalanceSen("bank", "bank", 100000, data.transactions), 97500);
  recordLocalBillPayment(data, { ...input, dueDate: "2027-02-28", date: "2027-02-28" }, { payment: "p2", transaction: "t2" });
  assert.equal(data.billPayments.length, 2);
  assert.equal(validateLocalData(data), true);
});

test("repayment retries and out-of-order reversals leave balances unchanged", () => {
  const data = workspace();
  data.loans.push(loan());
  const payment = { loanId: "loan", dueDate: "2027-01-31", accountId: "bank", amountSen: 12000, principalSen: 10000, date: "2027-01-31" };
  recordLocalRepayment(data, payment, { repayment: "r1", transaction: "t1" });
  const first = structuredClone(data);
  assert.throws(() => recordLocalRepayment(data, payment, { repayment: "retry", transaction: "retry-t" }), /schedule changed/);
  assert.deepEqual(data, first);
  recordLocalRepayment(data, { ...payment, dueDate: "2027-02-28", date: "2027-02-28" }, { repayment: "r2", transaction: "t2" });
  const second = structuredClone(data);
  assert.throws(() => reverseLocalRepayment(data, "r1"), /newer/);
  assert.deepEqual(data, second);
  reverseLocalRepayment(data, "r2");
  assert.deepEqual(data, first);
  reverseLocalRepayment(data, "r1");
  assert.deepEqual(data.loans[0], loan());
  assert.equal(data.transactions.length, 0);
});

test("repayment expense appears once in cash flow and net worth changes only by interest", () => {
  const data = workspace();
  data.loans.push(loan());
  const before = calculateNetWorth(data.accounts, data.transactions, [], data.loans).netWorthSen;
  recordLocalRepayment(data, { loanId: "loan", dueDate: "2027-01-31", accountId: "bank", amountSen: 12000, principalSen: 10000, date: "2027-01-31" },
    { repayment: "r", transaction: "t" });
  const after = calculateNetWorth(data.accounts, data.transactions, [], data.loans).netWorthSen;
  assert.equal(after, before - 2000);
  const entries = data.transactions.map((item) => ({ ...item, linked: true }));
  const summary = summarizeTransactions(entries, "2027-01", "all");
  const report = buildFinancialReport(entries, [{ id: "r", loanName: "Car", date: "2027-01-31", amountSen: 12000, principalSen: 10000 }],
    { start: "2027-01-01", end: "2027-01-31" });
  assert.equal(summary.expense, 12000);
  assert.equal(report.expense, 12000);
  assert.equal(report.interest, 2000);
  assert.equal(validateLocalData(data), true);
});

test("invalid amounts and reused IDs do not modify local financial records", () => {
  const data = workspace();
  data.loans.push(loan());
  data.bills.push({ id: "bill", name: "Rent", amountSen: 1000, dueDate: "2027-01-01", frequency: "once", category: "", archived: false });
  const before = structuredClone(data);
  const input = { billId: "bill", dueDate: "2027-01-01", accountId: "bank", amountSen: 1000, date: "2027-01-01" };
  for (const amountSen of [0, -1, 1.5, NaN, 10000000000]) {
    assert.throws(() => recordLocalBillPayment(data, { ...input, amountSen }, { payment: "p", transaction: "t" }));
  }
  assert.deepEqual(data, before);
  recordLocalBillPayment(data, input, { payment: "p", transaction: "t" });
  const paid = structuredClone(data);
  assert.throws(() => recordLocalRepayment(data, { loanId: "loan", dueDate: "2027-01-31", accountId: "bank",
    amountSen: 12000, principalSen: 10000, date: "2027-01-31" }, { repayment: "r", transaction: "t" }), /already been used/);
  assert.deepEqual(data, paid);
});
