import { formatDateKey } from "../settings/preferences";
import { useMemo, useState } from "react";
import { Button, Card } from "../components/ui";
import { billToday } from "./billSchedule";
import { financeMoney } from "./TransactionLedger";
import { buildFinancialReport, reportRange, type ReportRepayment, type ReportTransaction } from "./financialReportModel";

export function FinancialReport({ transactions, repayments }: { transactions: ReportTransaction[]; repayments: ReportRepayment[] }) {
  const [today] = useState(billToday);
  const [range, setRange] = useState(() => reportRange(today, "month"));
  const [preset, setPreset] = useState<"month" | "quarter" | "year" | "custom">("month");
  const report = useMemo(() => buildFinancialReport(transactions, repayments, range), [transactions, repayments, range]);
  function choose(next: "month" | "quarter" | "year" | "custom") {
    setPreset(next);
    if (next !== "custom") setRange(reportRange(today, next));
  }
  function printReport() {
    const body = document.body;
    const cleanup = () => body.classList.remove("printing-financial-report");
    body.classList.add("printing-financial-report");
    window.addEventListener("afterprint", cleanup, { once: true });
    try { window.print(); }
    catch (error) { cleanup(); window.removeEventListener("afterprint", cleanup); throw error; }
  }
  const maxTrend = Math.max(1, ...(report?.trends.flatMap((item) => [item.income, item.expense]) ?? []));
  return <section className="financial-report" aria-label="Financial reports">
    <header className="finance-heading"><div><p className="text-eyebrow">FINANCIAL INSIGHTS</p><h1 className="heading-display">Financial reports</h1><p className="text-body">Review income, spending and loan repayments.</p></div>
      <div className="export-actions"><Button disabled={!report} onClick={printReport} variant="secondary">Print / Save PDF</Button></div>
    </header>
    <div className="finance-category-actions" aria-label="Report period">{([["month", "This month"], ["quarter", "Last 3 months"], ["year", "This year"], ["custom", "Custom"]] as const).map(([key, label]) =>
      <Button key={key} aria-pressed={preset === key} onClick={() => choose(key)} variant={preset === key ? "secondary" : "ghost"}>{label}</Button>)}</div>
    {preset === "custom" && <div className="ledger-filters">
      <label className="task-field"><span>From</span><input type="date" value={range.start} onChange={(event) => setRange({ ...range, start: event.target.value })} /></label>
      <label className="task-field"><span>Through</span><input type="date" value={range.end} onChange={(event) => setRange({ ...range, end: event.target.value })} /></label>
    </div>}
    {!report ? <p className="task-form-error" role="alert">Choose a valid date range with the start on or before the end.</p> : <>
      <p className="account-privacy-note">{formatDateKey(range.start)} – {formatDateKey(range.end)}</p>
      <div className="report-totals">{[["Income", report.income], ["Expenses", report.expense], ["Net cash flow", report.net]].map(([label, value]) =>
        <Card key={label}><span>{label}</span><strong className={Number(value) < 0 ? "ledger-negative" : ""}>{financeMoney(Number(value))}</strong></Card>)}</div>
      <div className="report-columns">{[{ title: "Income by category", items: report.incomeCategories }, { title: "Expenses by category", items: report.expenseCategories }].map((group) =>
        <Card className="report-card" key={group.title}><h2>{group.title}</h2>{group.items.length ? group.items.map((item) => <div className="report-line" key={item.name}><span>{item.name}</span><strong>{financeMoney(item.amountSen)}</strong></div>) : <p>No records in this period.</p>}</Card>)}</div>
      <Card className="report-card"><h2>Monthly trends</h2><p className="account-privacy-note">Months with income or expenses. Transfers are excluded.</p>
        {report.trends.length ? report.trends.map((item) => <div className="report-trend" key={item.month}><strong>{item.month}</strong>
          <div><span>Income · {financeMoney(item.income)}</span><div className="report-bar"><i className="income" style={{ width: `${item.income / maxTrend * 100}%` }} /></div></div>
          <div><span>Expenses · {financeMoney(item.expense)}</span><div className="report-bar"><i className="expense" style={{ width: `${item.expense / maxTrend * 100}%` }} /></div></div>
        </div>) : <p>No monthly activity in this period.</p>}
      </Card>
      <Card className="report-card"><h2>Loan repayments</h2><div className="report-line"><span>Total paid</span><strong>{financeMoney(report.paid)}</strong></div>
        <div className="report-line"><span>Principal</span><strong>{financeMoney(report.principal)}</strong></div><div className="report-line"><span>Interest</span><strong>{financeMoney(report.interest)}</strong></div>
        <p className="account-privacy-note">Repayments are already included in expenses when recorded. These details are shown separately for reference.</p>
        {report.payments.map((item) => <div className="report-line" key={item.id}><span>{item.loanName} · {formatDateKey(item.date)}</span><strong>{financeMoney(item.amountSen)}</strong></div>)}
      </Card>
    </>}
  </section>;
}
