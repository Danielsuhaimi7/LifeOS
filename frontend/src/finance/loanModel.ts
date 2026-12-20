import { validBillDate } from "./billSchedule.ts";

export type LoanFrequency = "weekly" | "monthly" | "yearly";
export type LoanInput = {
  name: string;
  lender: string | null;
  originalPrincipalSen: number;
  outstandingPrincipalSen: number;
  installmentSen: number;
  frequency: LoanFrequency;
  nextDueDate: string;
  paymentAccountId: string | null;
  archived: boolean;
};

export function parseLoanAmount(value: string, allowZero = false): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const sen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(sen) && sen >= (allowZero ? 0 : 1) && sen <= 9999999999 ? sen : null;
}

export function validateLoan(input: LoanInput): string | null {
  if (!input.name.trim() || input.name.trim().length > 80) return "Enter a loan name of up to 80 characters.";
  if (input.lender && input.lender.trim().length > 80) return "Lender names can be up to 80 characters.";
  if (!Number.isSafeInteger(input.originalPrincipalSen) || input.originalPrincipalSen <= 0 || input.originalPrincipalSen > 9999999999) return "Enter a valid original principal.";
  if (!Number.isSafeInteger(input.outstandingPrincipalSen) || input.outstandingPrincipalSen < 0 || input.outstandingPrincipalSen > input.originalPrincipalSen) return "Outstanding principal must be between zero and the original principal.";
  if (!Number.isSafeInteger(input.installmentSen) || input.installmentSen <= 0 || input.installmentSen > 9999999999) return "Enter a valid installment amount.";
  if (!["weekly", "monthly", "yearly"].includes(input.frequency)) return "Choose a payment frequency.";
  if (!validBillDate(input.nextDueDate)) return "Choose a valid next payment date.";
  return null;
}

export function loanStatus(loan: LoanInput, today: string): "Archived" | "Paid off" | "Overdue" | "Due today" | "Upcoming" {
  if (loan.archived) return "Archived";
  if (loan.outstandingPrincipalSen === 0) return "Paid off";
  if (loan.nextDueDate < today) return "Overdue";
  return loan.nextDueDate === today ? "Due today" : "Upcoming";
}
