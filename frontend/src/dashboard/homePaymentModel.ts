import { firstUnpaidBillOccurrence, validBillDate, type BillFrequency } from "../finance/billSchedule.ts";

type HomeBill = { id: string; name: string; amountSen: number; dueDate: string; frequency: BillFrequency; archived: boolean };
type HomePayment = { billId: string; dueDate: string };
type HomeLoan = { id: string; name: string; installmentSen: number; nextDueDate: string; outstandingPrincipalSen: number; archived: boolean };
export type HomePaymentItem = { id: string; name: string; amountSen: number; dueDate: string; kind: "Bill" | "Loan" };

export function upcomingHomePayments(bills: HomeBill[], payments: HomePayment[], loans: HomeLoan[], today: string): HomePaymentItem[] {
  if (!validBillDate(today)) return [];
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const lastDay = end.toISOString().slice(0, 10);
  const items: HomePaymentItem[] = [];
  for (const bill of bills) {
    if (bill.archived) continue;
    const paid = new Set(payments.filter((payment) => payment.billId === bill.id).map((payment) => payment.dueDate));
    const occurrence = firstUnpaidBillOccurrence(bill.dueDate, bill.frequency, paid);
    if (occurrence && occurrence.date <= lastDay) items.push({ id: `bill-${bill.id}`, name: bill.name, amountSen: bill.amountSen, dueDate: occurrence.date, kind: "Bill" });
  }
  for (const loan of loans) {
    if (!loan.archived && loan.outstandingPrincipalSen > 0 && validBillDate(loan.nextDueDate) && loan.nextDueDate <= lastDay) {
      items.push({ id: `loan-${loan.id}`, name: loan.name, amountSen: loan.installmentSen, dueDate: loan.nextDueDate, kind: "Loan" });
    }
  }
  return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name));
}
