import { formatDateKey, formatMoney } from "../settings/preferences";
import { useMemo, useState } from "react";
import { Button, Card } from "../components/ui";
import { billToday } from "./billSchedule";
import { dailyLedgerNet, shiftLedgerMonth, summarizeTransactions, type LedgerEntry, type LedgerKind } from "./transactionSummary";
import { downloadTransactionsCsv } from "./transactionExport";

export function financeMoney(sen: number) {
  return formatMoney(sen);
}
const colors = ["#527b68", "#b47b4e", "#6389a7", "#9278a2", "#9b9b78", "#87918b"];
export function TransactionLedger({ entries, onAdd, onOpen, canAdd = true }: {
  entries: LedgerEntry[]; onAdd: (kind: LedgerKind) => void; onOpen: (entry: LedgerEntry) => void; canAdd?: boolean;
}) {
  const [month, setMonth] = useState(() => billToday().slice(0, 7));
  const [kind, setKind] = useState<"all" | LedgerKind>("all");
  const summary = useMemo(() => summarizeTransactions(entries, month, kind), [entries, month, kind]);
  const slices = summary.breakdown.slice(0, 5);
  if (summary.breakdown.length > 5) slices.push({ name: "Other categories", amountSen: summary.breakdown.slice(5).reduce((sum, item) => sum + item.amountSen, 0) });
  let position = 0;
  const stops = slices.map((item, index) => {
    const start = position;
    position += summary.expense ? item.amountSen / summary.expense * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${position}%`;
  });
  return <section className="transaction-ledger" aria-label="Transactions">
    <header className="finance-heading"><div><p className="text-eyebrow">INCOME AND SPENDING</p><h1 className="heading-display">Transactions</h1><p className="text-body">Review your money in and out.</p></div><Button disabled={!canAdd} onClick={() => onAdd("expense")} variant="primary">＋ Add transaction</Button></header>
    <div className="ledger-filters">
      <div className="ledger-month-picker">
        <button type="button" aria-label="Previous month" onClick={() => setMonth((value) => shiftLedgerMonth(value, -1))}>‹</button>
        <label className="task-field"><span>Month</span><input type="month" value={month} onChange={(event) => { if (event.target.value) setMonth(event.target.value); }} /></label>
        <button type="button" aria-label="Next month" onClick={() => setMonth((value) => shiftLedgerMonth(value, 1))}>›</button>
      </div>
      <label className="task-field"><span>Transaction type</span><select value={kind} onChange={(event) => setKind(event.target.value as "all" | LedgerKind)}>
        <option value="all">All transactions</option><option value="expense">Expenses</option><option value="income">Income</option><option value="transfer">Transfers</option>
      </select></label>
    </div>
    <div className="finance-category-actions export-actions" aria-label="Transaction exports">
      <Button disabled={!summary.days.length} onClick={() => downloadTransactionsCsv(summary.days.flatMap(([, items]) => items), `lifeos-transactions-${month}.csv`)} variant="secondary">Export view CSV</Button>
      <Button disabled={!entries.length} onClick={() => downloadTransactionsCsv([...entries].sort((a, b) => b.date.localeCompare(a.date)), "lifeos-transactions-all.csv")} variant="ghost">Export all CSV</Button>
    </div>
    <Card className="ledger-overview"><div className="ledger-chart-area">
      <div><p className="text-eyebrow">MONTHLY OVERVIEW</p><h2>Spending breakdown</h2>
        <div className="ledger-donut" style={{ background: stops.length ? `conic-gradient(${stops.join(", ")})` : "var(--color-surface-subtle)" }}>
          <div><span>Spent</span><strong>{financeMoney(summary.expense)}</strong></div>
        </div>
      </div>
      <div className="ledger-legend">{slices.length ? slices.map((item, index) => <div key={item.name}><i style={{ background: colors[index % colors.length] }} /><span>{item.name}</span><strong>{Math.round(item.amountSen / summary.expense * 100)}%</strong></div>) : <p>No expenses this month.</p>}</div>
    </div><div className="ledger-totals"><div><span>In</span><strong className="ledger-positive">{financeMoney(summary.income)}</strong></div><div><span>Out</span><strong className="ledger-negative">{financeMoney(summary.expense)}</strong></div><div><span>Net</span><strong className={summary.net < 0 ? "ledger-negative" : "ledger-positive"}>{financeMoney(summary.net)}</strong></div></div>
      <p className="finance-planning-empty">Monthly totals exclude transfers.</p>
    </Card>
    <div className="ledger-days">{summary.days.length ? summary.days.map(([date, items]) => <section key={date}>
      <h2 className="ledger-day-heading"><span>{formatDateKey(date)}</span><span className={dailyLedgerNet(items) < 0 ? "ledger-negative" : "ledger-positive"}>{financeMoney(dailyLedgerNet(items))}</span></h2>
      <Card className="ledger-day-card">{items.map((entry) => <button type="button" className="ledger-row ledger-row-open" key={entry.id} onClick={() => onOpen(entry)} aria-label={`Open transaction ${entry.memo || entry.category || entry.kind}`}>
        <span className={`transaction-kind-mark is-${entry.kind}`} aria-hidden="true">{entry.kind === "income" ? "↙" : entry.kind === "expense" ? "↗" : "⇄"}</span>
        <div className="finance-transaction-main"><strong>{entry.memo || entry.category || entry.kind}</strong><span>{[entry.category, entry.account].filter(Boolean).join(" · ")}</span></div>
        <strong className={`finance-transaction-amount is-${entry.kind}`}>{entry.kind === "expense" ? "−" : entry.kind === "income" ? "+" : "↔ "}{financeMoney(entry.amountSen)}</strong>
        <span className="ledger-open-chevron" aria-hidden="true">›</span>
      </button>)}</Card>
    </section>) : <Card><p>No matching transactions for this month.</p></Card>}</div>
  </section>;
}
