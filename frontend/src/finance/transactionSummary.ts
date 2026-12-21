export type LedgerKind = "income" | "expense" | "transfer";
export type LedgerEntry = {
  id: string; kind: LedgerKind; amountSen: number; date: string; category: string; account: string; destination?: string; memo: string; linked: boolean;
};

export function shiftLedgerMonth(month: string, offset: number) {
  const [year, index] = month.split("-").map(Number);
  if (!/^\d{4}-\d{2}$/.test(month) || index < 1 || index > 12 || !Number.isInteger(offset)) return month;
  const date = new Date(Date.UTC(year, index - 1 + offset, 1));
  return Number.isNaN(date.getTime()) ? month : date.toISOString().slice(0, 7);
}

export function dailyLedgerNet(entries: LedgerEntry[]) {
  return entries.reduce((sum, entry) => sum + (entry.kind === "income" ? entry.amountSen : entry.kind === "expense" ? -entry.amountSen : 0), 0);
}

export function summarizeTransactions(entries: LedgerEntry[], month: string, kind: "all" | LedgerKind) {
  const monthly = entries.filter((entry) => entry.date.startsWith(month + "-"));
  const income = monthly.filter((entry) => entry.kind === "income").reduce((sum, entry) => sum + entry.amountSen, 0);
  const expense = monthly.filter((entry) => entry.kind === "expense").reduce((sum, entry) => sum + entry.amountSen, 0);
  const categories = new Map<string, number>();
  for (const entry of monthly.filter((item) => item.kind === "expense")) {
    const label = entry.category || "Uncategorized";
    categories.set(label, (categories.get(label) ?? 0) + entry.amountSen);
  }
  const breakdown = [...categories].map(([name, amountSen]) => ({ name, amountSen })).sort((a, b) => b.amountSen - a.amountSen || a.name.localeCompare(b.name));
  const filtered = monthly.filter((entry) => kind === "all" || entry.kind === kind).sort((a, b) => b.date.localeCompare(a.date));
  const days = new Map<string, LedgerEntry[]>();
  for (const entry of filtered) days.set(entry.date, [...(days.get(entry.date) ?? []), entry]);
  return { income, expense, net: income - expense, breakdown, days: [...days] };
}
