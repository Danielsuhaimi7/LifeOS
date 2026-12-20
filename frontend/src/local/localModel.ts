import { billOccurrenceDate, firstUnpaidBillOccurrence, validBillDate, type BillFrequency } from "../finance/billSchedule.ts";
import { planLoanRepayment } from "../finance/loanRepaymentModel.ts";
import { validateLoan, type LoanInput } from "../finance/loanModel.ts";
import { validateSavingsGoal, type SavingsGoalInput } from "../finance/savingsModel.ts";
import { type AssetInput } from "../finance/assetModel.ts";

export type LocalTask = { id: string; title: string; description: string; category?: string; dueDate: string; priority: "low" | "normal" | "high"; done: boolean; repeat: "none" | "daily" | "weekly" | "monthly"; anchor: string; index: number };
export type LocalAppointment = { id: string; title: string; date: string; start: string; end: string; location: string; details: string };
export type LocalNote = { id: string; title: string; body: string; kind: "plain" | "checklist"; folder: string };
export type LocalAccount = { id: string; name: string; type: "cash" | "bank" | "investment" | "creditCard" | "other"; openingBalanceSen: number; archived: boolean };
export type LocalTransaction = { id: string; kind: "income" | "expense" | "transfer"; amountSen: number; accountId: string; toAccountId: string | null; date: string; category: string; memo: string; linked?: "bill" | "loan" };
export type LocalBill = { id: string; name: string; amountSen: number; dueDate: string; frequency: BillFrequency; category: string; archived: boolean };
export type LocalBillPayment = { id: string; billId: string; dueDate: string; transactionId: string };
export type LocalLoan = LoanInput & { id: string; scheduleAnchorDate?: string | null; scheduleIndex?: number; lastRepaymentId?: string | null };
export type LocalRepayment = { id: string; loanId: string; transactionId: string; amountSen: number; principalSen: number; date: string; previousLoan: LocalLoan };
export type LocalGoal = SavingsGoalInput & { id: string; savedSen: number };
export type LocalContribution = { id: string; goalId: string; amountSen: number; date: string; note: string };
export type LocalAsset = AssetInput & { id: string };
export type LocalData = {
  version: 1;
  tasks: LocalTask[]; appointments: LocalAppointment[]; notes: LocalNote[];
  accounts: LocalAccount[]; transactions: LocalTransaction[]; bills: LocalBill[]; billPayments: LocalBillPayment[];
  loans: LocalLoan[]; repayments: LocalRepayment[]; goals: LocalGoal[]; contributions: LocalContribution[]; assets: LocalAsset[];
};

export function emptyLocalData(): LocalData {
  return { version: 1, tasks: [], appointments: [], notes: [], accounts: [], transactions: [], bills: [], billPayments: [], loans: [], repayments: [], goals: [], contributions: [], assets: [] };
}

export function localId() { return crypto.randomUUID(); }

export function nextTaskDate(task: LocalTask): string | null {
  if (!validBillDate(task.anchor) || task.repeat === "none") return null;
  if (task.repeat === "daily") {
    const date = new Date(`${task.anchor}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + task.index + 1);
    return date.getUTCFullYear() <= 9999 ? date.toISOString().slice(0, 10) : null;
  }
  return billOccurrenceDate(task.anchor, task.repeat, task.index + 1);
}

export function completeLocalTask(data: LocalData, id: string, nextId: string) {
  const task = data.tasks.find((item) => item.id === id);
  if (!task || task.done) return;
  task.done = true;
  const next = nextTaskDate(task);
  if (next) data.tasks.push({ ...task, id: nextId, done: false, dueDate: next, index: task.index + 1 });
}

export function recordLocalBillPayment(data: LocalData, input: { billId: string; dueDate: string; accountId: string; amountSen: number; date: string }, ids: { payment: string; transaction: string }) {
  const bill = data.bills.find((item) => item.id === input.billId);
  const account = data.accounts.find((item) => item.id === input.accountId && !item.archived);
  if (!bill || bill.archived || !account) throw new Error("Choose an active bill and account.");
  if (!validBillDate(input.date) || !Number.isSafeInteger(input.amountSen) || input.amountSen <= 0 || input.amountSen > 9999999999) throw new Error("Enter a valid amount and date.");
  if (data.billPayments.some((item) => item.id === ids.payment) || data.transactions.some((item) => item.id === ids.transaction)) throw new Error("This payment ID has already been used.");
  const paid = new Set(data.billPayments.filter((item) => item.billId === bill.id).map((item) => item.dueDate));
  const occurrence = firstUnpaidBillOccurrence(bill.dueDate, bill.frequency, paid);
  if (!occurrence) throw new Error("This bill is already paid.");
  if (occurrence.date !== input.dueDate) throw new Error("This bill occurrence was already paid or the schedule changed. Reopen the payment form.");
  data.transactions.push({ id: ids.transaction, kind: "expense", amountSen: input.amountSen, accountId: account.id, toAccountId: null, date: input.date, category: bill.category, memo: bill.name, linked: "bill" });
  data.billPayments.push({ id: ids.payment, billId: bill.id, dueDate: occurrence.date, transactionId: ids.transaction });
}

export function recordLocalRepayment(data: LocalData, input: { loanId: string; dueDate: string; accountId: string; amountSen: number; principalSen: number; date: string }, ids: { repayment: string; transaction: string }) {
  const loan = data.loans.find((item) => item.id === input.loanId);
  const account = data.accounts.find((item) => item.id === input.accountId && !item.archived);
  if (!loan || !account || !validBillDate(input.date)) throw new Error("Choose an active loan, account and date.");
  if (data.repayments.some((item) => item.id === ids.repayment) || data.transactions.some((item) => item.id === ids.transaction)) throw new Error("This repayment ID has already been used.");
  const plan = planLoanRepayment(loan, input);
  data.repayments.push({ id: ids.repayment, loanId: loan.id, transactionId: ids.transaction, amountSen: input.amountSen, principalSen: input.principalSen, date: input.date, previousLoan: { ...loan } });
  data.transactions.push({ id: ids.transaction, kind: "expense", amountSen: input.amountSen, accountId: account.id, toAccountId: null, date: input.date, category: "Loan", memo: loan.name, linked: "loan" });
  Object.assign(loan, { outstandingPrincipalSen: plan.outstandingPrincipalSen, nextDueDate: plan.nextDueDate, scheduleAnchorDate: plan.anchorDate, scheduleIndex: plan.nextIndex, lastRepaymentId: ids.repayment });
}

export function reverseLocalRepayment(data: LocalData, id: string) {
  const repayment = data.repayments.find((item) => item.id === id);
  const loan = data.loans.find((item) => item.id === repayment?.loanId);
  if (!repayment || !loan || loan.lastRepaymentId !== id) throw new Error("Reverse newer repayments first.");
  data.loans = data.loans.map((item) => item.id === loan.id ? { ...repayment.previousLoan } : item);
  data.repayments = data.repayments.filter((item) => item.id !== id);
  data.transactions = data.transactions.filter((item) => item.id !== repayment.transactionId);
}

export function checkLocalLoan(input: LoanInput) { return validateLoan(input); }
export function checkLocalGoal(input: SavingsGoalInput) { return validateSavingsGoal(input); }
