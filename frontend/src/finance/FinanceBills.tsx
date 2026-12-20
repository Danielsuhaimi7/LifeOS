import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { Button, Card } from "../components/ui";
import {
  billToday, nextBillDate, saveBill, setBillArchived, subscribeToBills, validBillDate,
  type BillFrequency, type BillInput, type LifeBill,
} from "./billRepository";
import type { LifeCategory } from "./transactionRepository";

const frequencyLabels: Record<BillFrequency, string> = {
  once: "One time", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly",
};

function currency(amountSen: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(amountSen / 100);
}

function displayDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function amountToSen(value: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= 9999999999 ? amount : null;
}

function BillEditor({ bill, categories, saving, onSave, onCancel }: {
  bill: LifeBill | null;
  categories: LifeCategory[];
  saving: boolean;
  onSave: (input: BillInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(bill?.name ?? "");
  const [amount, setAmount] = useState(bill ? (bill.amountSen / 100).toFixed(2) : "");
  const [dueDate, setDueDate] = useState(bill?.dueDate ?? billToday());
  const [frequency, setFrequency] = useState<BillFrequency>(bill?.frequency ?? "monthly");
  const [categoryId, setCategoryId] = useState(bill?.categoryId ?? "");
  const [notes, setNotes] = useState(bill?.notes ?? "");
  const [error, setError] = useState("");
  const expenseCategories = categories.filter((item) => item.kind === "expense" && (!item.archived || item.id === bill?.categoryId));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountSen = amountToSen(amount);
    if (!name.trim() || name.trim().length > 80) return setError("Enter a bill name of up to 80 characters.");
    if (amountSen === null) return setError("Enter an amount greater than zero with up to two decimal places.");
    if (!validBillDate(dueDate)) return setError("Choose a valid due date.");
    if (categoryId && !expenseCategories.some((item) => item.id === categoryId)) return setError("Choose an available expense category.");
    setError("");
    await onSave({ name: name.trim(), amountSen, dueDate, frequency, categoryId: categoryId || null, notes: notes.trim() || null, archived: bill?.archived ?? false });
  }

  return <Card className="finance-bill-editor">
    <h3>{bill ? "Edit bill" : "Add a bill or commitment"}</h3>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Name</span><input maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="e.g. Internet bill" required value={name} /></label>
      <label className="task-field"><span>Expected amount (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required value={amount} /></div></label>
      <label className="task-field"><span>First due date</span><input onChange={(event) => setDueDate(event.target.value)} required type="date" value={dueDate} /></label>
      <label className="task-field"><span>Repeats</span><select onChange={(event) => setFrequency(event.target.value as BillFrequency)} value={frequency}>{Object.entries(frequencyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="task-field"><span>Expense category</span><select onChange={(event) => setCategoryId(event.target.value)} value={categoryId}><option value="">No category</option>{expenseCategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.archived ? " (archived)" : ""}</option>)}</select></label>
      <label className="task-field"><span>Notes (optional)</span><input maxLength={1000} onChange={(event) => setNotes(event.target.value)} value={notes} /></label>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving} type="submit" variant="secondary">{bill ? "Save bill" : "Add bill"}</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

export function FinanceBills({ categories, onError }: { categories: LifeCategory[]; onError: (error: unknown) => void }) {
  const { user } = useAuth();
  const [bills, setBills] = useState<LifeBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<{ bill: LifeBill | null } | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<string | null>(null);
  const today = billToday();

  useEffect(() => {
    if (!user) { setBills([]); setLoading(false); return; }
    setLoading(true);
    return subscribeToBills(user.uid, (items) => { setBills(items); setLoading(false); }, (error) => { onError(error); setLoading(false); });
  }, [user, onError]);

  const visible = useMemo(() => bills.filter((bill) => bill.archived === showArchived)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name)), [bills, showArchived]);

  async function save(input: BillInput) {
    if (!user) return;
    setSaving(true);
    try { await saveBill(user.uid, input, editor?.bill?.id); setEditor(null); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }

  async function archive(bill: LifeBill) {
    if (!user) return;
    setSaving(true);
    try { await setBillArchived(user.uid, bill.id, !bill.archived); setPendingArchive(null); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }

  return <section className="finance-planning" aria-label="Bills and recurring commitments">
    <div className="finance-section-heading"><div><p className="text-eyebrow">PLAN YOUR COMMITMENTS</p><h2>Bills &amp; recurring commitments</h2></div><Button onClick={() => setEditor({ bill: null })} variant="secondary">＋ Add bill</Button></div>
    {editor && <BillEditor key={editor.bill?.id ?? "new"} bill={editor.bill} categories={categories} saving={saving} onSave={save} onCancel={() => setEditor(null)} />}
    <div className="finance-category-actions"><Button onClick={() => { setShowArchived(false); setPendingArchive(null); }} variant={showArchived ? "ghost" : "secondary"}>Active</Button><Button onClick={() => { setShowArchived(true); setPendingArchive(null); }} variant={showArchived ? "secondary" : "ghost"}>Archived</Button></div>
    {loading ? <p className="finance-planning-empty">Loading bills…</p> : visible.length === 0 ? <Card className="finance-empty finance-empty--compact"><p>{showArchived ? "No archived bills." : "No bills yet. Add a bill to track its due date and schedule."}</p></Card> : <div className="finance-budget-list">{visible.map((bill) => {
      const status = bill.archived ? "Archived" : bill.dueDate < today ? "Overdue" : bill.dueDate === today ? "Due today" : "Upcoming";
      const next = nextBillDate(bill.dueDate, bill.frequency, today);
      const category = categories.find((item) => item.id === bill.categoryId);
      return <Card className="finance-budget-row" key={bill.id}>
        <div className="finance-budget-row-heading"><div><strong>{bill.name}</strong><span>{currency(bill.amountSen)} · {frequencyLabels[bill.frequency]} · {status}</span>
          <span>First due {displayDate(bill.dueDate)}{category ? ` · ${category.name}` : ""}</span>
          {!bill.archived && bill.frequency !== "once" && next && next !== bill.dueDate && <span>Next scheduled date {displayDate(next)}</span>}
          {bill.notes && <span>{bill.notes}</span>}
        </div><div className="finance-category-actions">
          <Button onClick={() => setEditor({ bill })} variant="ghost">Edit</Button>
          {pendingArchive === bill.id ? <><span>{bill.archived ? "Restore bill?" : "Archive bill?"}</span><Button disabled={saving} onClick={() => void archive(bill)} variant="ghost">Confirm</Button><Button onClick={() => setPendingArchive(null)} variant="ghost">Cancel</Button></> : <Button onClick={() => setPendingArchive(bill.id)} variant="ghost">{bill.archived ? "Restore" : "Archive"}</Button>}
        </div></div>
      </Card>;
    })}</div>}
  </section>;
}
