import { useState, type FormEvent } from "react";
import { Button, Card } from "../components/ui";
import { formatMoney } from "../settings/preferences";
import { billToday } from "./billSchedule";
import { allocationAmount, allocationTotals, parseAllocationPlans, type AllocationPlans } from "./allocationModel";

type Row = { id: string; name: string; amount: string };
type Draft = { income: string; rows: Row[] };
const decimal = (sen: number) => (sen / 100).toFixed(2);

export function MoneyAllocation({ scope, entries }: {
  scope: string; entries: { kind: string; date: string; amountSen: number }[];
}) {
  const storageKey = `lifeos-allocation-v1:${scope}`;
  const [month, setMonth] = useState(() => billToday().slice(0, 7));
  const [plans, setPlans] = useState<AllocationPlans>(() => {
    try { return parseAllocationPlans(JSON.parse(localStorage.getItem(storageKey) || "{}")); }
    catch { return {}; }
  });
  const [draft, setDraft] = useState<Draft>(() => ({ income: "", rows: [] }));
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const actualIncome = entries.filter((entry) => entry.kind === "income" && entry.date.startsWith(month + "-")).reduce((sum, entry) => sum + entry.amountSen, 0);
  const plan = plans[month];
  const totals = plan ? allocationTotals(plan) : null;

  function start() {
    setDraft(plan ? { income: decimal(plan.incomeSen), rows: plan.allocations.map((item) => ({ id: item.id, name: item.name, amount: decimal(item.amountSen) })) }
      : { income: decimal(actualIncome), rows: [] });
    setEditing(true); setMessage("");
  }
  function save(event: FormEvent) {
    event.preventDefault();
    const incomeSen = allocationAmount(draft.income);
    const rows = draft.rows.map((row) => ({ id: row.id, name: row.name.trim(), amountSen: allocationAmount(row.amount) }));
    if (incomeSen === null || rows.some((row) => !row.name || row.name.length > 80 || row.amountSen === null)) {
      setMessage("Enter valid amounts and a name for each allocation."); return;
    }
    const next = { ...plans, [month]: { incomeSen, allocations: rows.map((row) => ({ ...row, amountSen: row.amountSen! })) } };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setPlans(next); setEditing(false); setMessage("Allocation plan saved in this browser.");
    } catch { setMessage("Could not save the plan in this browser."); }
  }
  function updateRow(id: string, change: Partial<Row>) {
    setDraft((value) => ({ ...value, rows: value.rows.map((row) => row.id === id ? { ...row, ...change } : row) }));
  }
  return <section className="finance-planning" id="allocation" aria-label="Money allocation">
    <div className="finance-section-heading"><div><p className="text-eyebrow">MONTHLY PLANNING</p><h2>Money allocation</h2></div></div>
    <Card className="finance-planning-card">
      <label className="task-field"><span>Planning month</span><input type="month" value={month} disabled={editing} onChange={(event) => { if (event.target.value) { setMonth(event.target.value); setMessage(""); } }} /></label>
      <p>Recorded income this month · {formatMoney(actualIncome)}</p>
      {editing ? <form className="allocation-form" onSubmit={save}>
        <label className="task-field"><span>Planned income (MYR)</span><input required inputMode="decimal" value={draft.income} onChange={(event) => setDraft({ ...draft, income: event.target.value })} /></label>
        {draft.rows.map((row) => <div className="allocation-edit-row" key={row.id}>
          <label className="task-field"><span>Purpose</span><input required maxLength={80} placeholder="e.g. Savings" value={row.name} onChange={(event) => updateRow(row.id, { name: event.target.value })} /></label>
          <label className="task-field"><span>Amount (MYR)</span><input required inputMode="decimal" value={row.amount} onChange={(event) => updateRow(row.id, { amount: event.target.value })} /></label>
          <Button variant="ghost" onClick={() => setDraft({ ...draft, rows: draft.rows.filter((item) => item.id !== row.id) })}>Remove</Button>
        </div>)}
        <div className="finance-category-actions">
          <Button variant="secondary" onClick={() => setDraft({ ...draft, rows: [...draft.rows, { id: crypto.randomUUID(), name: "", amount: "" }] })}>Add purpose</Button>
          <Button type="submit">Save plan</Button>
          <Button variant="ghost" onClick={() => { setEditing(false); setMessage(""); }}>Cancel</Button>
        </div>
      </form> : <>
        {plan && totals ? <>
          <div className="allocation-summary">
            <div><span>Planned income</span><strong>{formatMoney(plan.incomeSen)}</strong></div>
            <div><span>Allocated</span><strong>{formatMoney(totals.allocated)}</strong></div>
            <div><span>{totals.remaining < 0 ? "Over allocated" : "Unallocated"}</span><strong>{formatMoney(Math.abs(totals.remaining))}</strong></div>
          </div>
          {plan.allocations.map((item) => <div className="dashboard-payment-row" key={item.id}><strong>{item.name}</strong><strong>{formatMoney(item.amountSen)}</strong></div>)}
        </> : <p className="settings-note">Create a plan for bills, savings and everyday spending.</p>}
        <Button variant="secondary" onClick={start}>{plan ? "Edit plan" : "Create plan"}</Button>
      </>}
      <p className="settings-note">Plans are stored in this browser and do not move money or sync across devices.</p>
      {message && <p role="status">{message}</p>}
    </Card>
  </section>;
}
