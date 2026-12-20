import test from "node:test";
import assert from "node:assert/strict";
import { buildFinancialReport, reportRange, validReportRange } from "../src/finance/financialReportModel.ts";

test("report periods handle year boundaries", () => {
  assert.deepEqual(reportRange("2027-01-15", "quarter"), { start: "2026-11-01", end: "2027-01-15" });
  assert.deepEqual(reportRange("2027-01-15", "year"), { start: "2027-01-01", end: "2027-01-15" });
  assert.equal(validReportRange({ start: "2027-02-01", end: "2027-01-01" }), false);
});

test("reports filter dates, exclude transfers and keep repayments separate from cash flow", () => {
  const transactions = [
    { kind: "income", amountSen: 100000, date: "2027-01-01", category: "Salary" },
    { kind: "expense", amountSen: 12000, date: "2027-01-31", category: "Loan" },
    { kind: "expense", amountSen: 3000, date: "2027-02-01", category: "Food" },
    { kind: "transfer", amountSen: 20000, date: "2027-01-20", category: "" },
  ];
  const payments = [{ id: "r", loanName: "Car", date: "2027-01-31", amountSen: 12000, principalSen: 10000 }];
  const report = buildFinancialReport(transactions, payments, { start: "2027-01-01", end: "2027-02-28" });
  assert.equal(report.income, 100000);
  assert.equal(report.expense, 15000);
  assert.equal(report.net, 85000);
  assert.equal(report.principal, 10000);
  assert.equal(report.interest, 2000);
  assert.equal(report.trends.length, 2);
  assert.equal(report.expenseCategories[0].name, "Loan");
});

test("invalid ranges do not produce misleading totals", () => {
  assert.equal(buildFinancialReport([], [], { start: "", end: "2027-01-01" }), null);
});
