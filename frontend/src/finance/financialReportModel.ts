import { validBillDate } from "./billSchedule.ts";
import type { LedgerKind } from "./transactionSummary.ts";

export type ReportTransaction = { kind: LedgerKind; amountSen: number; date: string; category: string };
export type ReportRepayment = { id: string; loanName: string; date: string; amountSen: number; principalSen: number };
export type ReportRange = { start: string; end: string };

export function reportRange(today: string, preset: "month" | "quarter" | "year"): ReportRange {
  const [year, month] = today.split("-").map(Number);
  const firstMonth = preset === "year" ? 1 : preset === "quarter" ? Math.max(1, month - 2) : month;
  // A rolling three-month period may start in the previous year.
  const start = preset === "quarter" ? new Date(Date.UTC(year, month - 3, 1)).toISOString().slice(0, 10)
    : `${year}-${String(firstMonth).padStart(2, "0")}-01`;
  return { start, end: today };
}

export function validReportRange(range: ReportRange) {
  return validBillDate(range.start) && validBillDate(range.end) && range.start <= range.end;
}

export function buildFinancialReport(transactions: ReportTransaction[], repayments: ReportRepayment[], range: ReportRange) {
  if (!validReportRange(range)) return null;
  const inRange = (date: string) => date >= range.start && date <= range.end;
  const selected = transactions.filter((item) => item.kind !== "transfer" && inRange(item.date));
  let income = 0, expense = 0;
  const incomeCategories = new Map<string, number>();
  const expenseCategories = new Map<string, number>();
  const months = new Map<string, { month: string; income: number; expense: number }>();
  for (const item of selected) {
    const month = item.date.slice(0, 7);
    const trend = months.get(month) ?? { month, income: 0, expense: 0 };
    const categories = item.kind === "income" ? incomeCategories : expenseCategories;
    const category = item.category || "Uncategorized";
    categories.set(category, (categories.get(category) ?? 0) + item.amountSen);
    if (item.kind === "income") { income += item.amountSen; trend.income += item.amountSen; }
    else { expense += item.amountSen; trend.expense += item.amountSen; }
    months.set(month, trend);
  }
  const breakdown = (map: Map<string, number>) => [...map].map(([name, amountSen]) => ({ name, amountSen })).sort((a, b) => b.amountSen - a.amountSen);
  const payments = repayments.filter((item) => inRange(item.date)).sort((a, b) => b.date.localeCompare(a.date));
  const principal = payments.reduce((sum, item) => sum + item.principalSen, 0);
  const paid = payments.reduce((sum, item) => sum + item.amountSen, 0);
  return { income, expense, net: income - expense, incomeCategories: breakdown(incomeCategories), expenseCategories: breakdown(expenseCategories),
    trends: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)), payments, principal, interest: paid - principal, paid };
}
