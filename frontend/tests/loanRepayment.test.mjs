import test from "node:test";
import assert from "node:assert/strict";
import { planLoanRepayment } from "../src/finance/loanRepaymentModel.ts";

const loan = {
  name: "Car loan", lender: null, originalPrincipalSen: 1000000, outstandingPrincipalSen: 750000,
  installmentSen: 58200, frequency: "monthly", nextDueDate: "2027-01-31", paymentAccountId: null, archived: false,
};
const payment = { dueDate: "2027-01-31", amountSen: 58200, principalSen: 50000 };

test("splits a repayment and advances the anchored schedule", () => {
  const plan = planLoanRepayment(loan, payment);
  assert.equal(plan.outstandingPrincipalSen, 700000);
  assert.equal(plan.interestSen, 8200);
  assert.equal(plan.nextDueDate, "2027-02-28");
  const next = planLoanRepayment({
    ...loan, outstandingPrincipalSen: plan.outstandingPrincipalSen, nextDueDate: plan.nextDueDate,
    scheduleAnchorDate: plan.anchorDate, scheduleIndex: plan.nextIndex,
  }, { ...payment, dueDate: plan.nextDueDate });
  assert.equal(next.nextDueDate, "2027-03-31");
});

test("rejects stale, archived, duplicate and invalid repayments", () => {
  assert.throws(() => planLoanRepayment(loan, { ...payment, dueDate: "2027-02-28" }));
  assert.throws(() => planLoanRepayment({ ...loan, archived: true }, payment));
  assert.throws(() => planLoanRepayment({ ...loan, outstandingPrincipalSen: 0 }, payment));
  assert.throws(() => planLoanRepayment(loan, { ...payment, principalSen: 58201 }));
  assert.throws(() => planLoanRepayment(loan, { ...payment, amountSen: 800000, principalSen: 750001 }));
});

test("supports interest-only payments and final principal payments", () => {
  assert.equal(planLoanRepayment(loan, { ...payment, principalSen: 0 }).outstandingPrincipalSen, 750000);
  assert.equal(planLoanRepayment(loan, { ...payment, amountSen: 760000, principalSen: 750000 }).outstandingPrincipalSen, 0);
});
