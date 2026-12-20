import test from "node:test";
import assert from "node:assert/strict";
import { loanStatus, parseLoanAmount, validateLoan } from "../src/finance/loanModel.ts";

const loan = {
  name: "Car loan", lender: null, originalPrincipalSen: 1000000, outstandingPrincipalSen: 750000,
  installmentSen: 58200, frequency: "monthly", nextDueDate: "2027-01-27", paymentAccountId: null, archived: false,
};

test("parses MYR amounts as integer sen", () => {
  assert.equal(parseLoanAmount("582.05"), 58205);
  assert.equal(parseLoanAmount("0.1"), 10);
  assert.equal(parseLoanAmount("0"), null);
  assert.equal(parseLoanAmount("0", true), 0);
  assert.equal(parseLoanAmount("1.001"), null);
  assert.equal(parseLoanAmount("-5"), null);
});

test("validates principal and payment details", () => {
  assert.equal(validateLoan(loan), null);
  assert.ok(validateLoan({ ...loan, outstandingPrincipalSen: 1000001 }));
  assert.ok(validateLoan({ ...loan, installmentSen: 0 }));
  assert.ok(validateLoan({ ...loan, nextDueDate: "2027-02-29" }));
});

test("reports loan status using the next due date and balance", () => {
  assert.equal(loanStatus(loan, "2027-01-26"), "Upcoming");
  assert.equal(loanStatus(loan, "2027-01-27"), "Due today");
  assert.equal(loanStatus(loan, "2027-01-28"), "Overdue");
  assert.equal(loanStatus({ ...loan, outstandingPrincipalSen: 0 }, "2027-01-28"), "Paid off");
  assert.equal(loanStatus({ ...loan, archived: true }, "2027-01-28"), "Archived");
});
