import { billOccurrenceDate } from "./billSchedule.ts";
import type { LoanInput } from "./loanModel.ts";

export type RepaymentSchedule = LoanInput & {
  scheduleAnchorDate?: string | null;
  scheduleIndex?: number;
};

export function planLoanRepayment(loan: RepaymentSchedule, input: {
  dueDate: string; amountSen: number; principalSen: number;
}) {
  if (loan.archived || loan.outstandingPrincipalSen <= 0) throw new Error("This loan has no active balance.");
  if (input.dueDate !== loan.nextDueDate) throw new Error("The payment schedule changed. Reopen the repayment form.");
  if (!Number.isSafeInteger(input.amountSen) || input.amountSen <= 0 || input.amountSen > 9999999999) throw new Error("Enter a valid repayment amount.");
  if (!Number.isSafeInteger(input.principalSen) || input.principalSen < 0 || input.principalSen > input.amountSen || input.principalSen > loan.outstandingPrincipalSen) {
    throw new Error("Principal must be between zero and the smaller of the payment and outstanding balance.");
  }
  const anchorDate = loan.scheduleAnchorDate ?? loan.nextDueDate;
  const index = loan.scheduleIndex ?? 0;
  if (billOccurrenceDate(anchorDate, loan.frequency, index) !== loan.nextDueDate) throw new Error("The loan schedule is inconsistent.");
  const nextDueDate = billOccurrenceDate(anchorDate, loan.frequency, index + 1);
  if (!nextDueDate) throw new Error("The next payment date is outside the supported range.");
  return {
    anchorDate, index, nextDueDate, nextIndex: index + 1,
    outstandingPrincipalSen: loan.outstandingPrincipalSen - input.principalSen,
    interestSen: input.amountSen - input.principalSen,
  };
}
