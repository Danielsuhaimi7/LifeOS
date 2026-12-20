import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { Button, Card } from "../components/ui";
import { billToday, validBillDate } from "./billSchedule";
import { parseSavingsAmount, savingsProgress, validateSavingsGoal, type SavingsGoalInput } from "./savingsModel";
import {
  addSavingsContribution, reverseSavingsContribution, saveSavingsGoal, setSavingsArchived,
  subscribeToContributions, subscribeToSavings, type SavingsContribution, type SavingsGoal,
} from "./savingsRepository";

function currency(sen: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(sen / 100);
}

function displayDate(date: string) { return date.split("-").reverse().join("/"); }

function GoalEditor({ goal, saving, onSave, onCancel }: {
  goal: SavingsGoal | null; saving: boolean; onSave: (input: SavingsGoalInput) => Promise<void>; onCancel: () => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(goal ? (goal.targetSen / 100).toFixed(2) : "");
  const [date, setDate] = useState(goal?.targetDate ?? "");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetSen = parseSavingsAmount(target);
    if (targetSen === null) return setError("Enter a valid target amount in MYR.");
    const input = { name: name.trim(), targetSen, targetDate: date || null, archived: goal?.archived ?? false };
    const validation = validateSavingsGoal(input);
    if (validation) return setError(validation);
    setError("");
    await onSave(input);
  }
  return <Card className="finance-bill-editor"><h3>{goal ? "Edit savings goal" : "Add savings goal"}</h3>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Goal name</span><input maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="e.g. Emergency fund" required value={name} /></label>
      <label className="task-field"><span>Target (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setTarget(event.target.value)} required value={target} /></div></label>
      <label className="task-field"><span>Target date (optional)</span><input onChange={(event) => setDate(event.target.value)} type="date" value={date} /></label>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving} type="submit" variant="secondary">{goal ? "Save goal" : "Add goal"}</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

function ContributionEditor({ goal, saving, onSave, onCancel }: {
  goal: SavingsGoal; saving: boolean; onSave: (input: { amountSen: number; date: string; note: string | null }) => Promise<void>; onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(billToday);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountSen = parseSavingsAmount(amount);
    if (amountSen === null || !validBillDate(date)) return setError("Enter a valid contribution amount and date.");
    setError("");
    await onSave({ amountSen, date, note: note.trim() || null });
  }
  return <Card className="finance-bill-editor"><h3>Contribution · {goal.name}</h3>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Amount (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setAmount(event.target.value)} required value={amount} /></div></label>
      <label className="task-field"><span>Date</span><input onChange={(event) => setDate(event.target.value)} required type="date" value={date} /></label>
      <label className="task-field"><span>Note (optional)</span><input maxLength={500} onChange={(event) => setNote(event.target.value)} value={note} /></label>
      <p className="account-privacy-note">Contributions track goal progress and do not move money between accounts.</p>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving} type="submit" variant="secondary">Record contribution</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

export function FinanceSavings({ onError }: { onError: (error: unknown) => void }) {
  const { user } = useAuth();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<SavingsContribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archived, setArchived] = useState(false);
  const [editor, setEditor] = useState<{ goal: SavingsGoal | null } | null>(null);
  const [contributionGoal, setContributionGoal] = useState<SavingsGoal | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { setGoals([]); setContributions([]); setLoading(false); return; }
    setLoading(true);
    const ready = new Set<string>();
    const mark = (key: string) => { ready.add(key); if (ready.size === 2) setLoading(false); };
    const stopGoals = subscribeToSavings(user.uid, (items) => { setGoals(items); mark("goals"); }, (error) => { onError(error); mark("goals"); });
    const stopContributions = subscribeToContributions(user.uid, (items) => { setContributions(items); mark("contributions"); }, (error) => { onError(error); mark("contributions"); });
    return () => { stopGoals(); stopContributions(); };
  }, [user, onError]);

  async function run(action: () => Promise<void>, done?: () => void) {
    setSaving(true);
    try { await action(); setPendingAction(null); done?.(); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }
  async function save(input: SavingsGoalInput) {
    if (user) await run(() => saveSavingsGoal(user.uid, input, editor?.goal?.id), () => setEditor(null));
  }
  async function contribute(input: { amountSen: number; date: string; note: string | null }) {
    if (user && contributionGoal) await run(() => addSavingsContribution(user.uid, { ...input, goalId: contributionGoal.id }), () => setContributionGoal(null));
  }

  const visible = goals.filter((goal) => goal.archived === archived).sort((a, b) => a.name.localeCompare(b.name));
  return <section id="savings" className="finance-planning" aria-label="Savings goals">
    <div className="finance-section-heading"><div><p className="text-eyebrow">PLAN YOUR SAVINGS</p><h2>Savings goals</h2></div><Button onClick={() => { setContributionGoal(null); setEditor({ goal: null }); }} variant="secondary">＋ Add goal</Button></div>
    {editor && <GoalEditor key={editor.goal?.id ?? "new"} goal={editor.goal} saving={saving} onSave={save} onCancel={() => setEditor(null)} />}
    {contributionGoal && <ContributionEditor key={contributionGoal.id} goal={contributionGoal} saving={saving} onSave={contribute} onCancel={() => setContributionGoal(null)} />}
    <div className="finance-category-actions"><Button onClick={() => setArchived(false)} variant={archived ? "ghost" : "secondary"}>Active</Button><Button onClick={() => setArchived(true)} variant={archived ? "secondary" : "ghost"}>Archived</Button></div>
    {loading ? <p className="finance-planning-empty">Loading savings goals…</p> : !visible.length ? <Card className="finance-empty finance-empty--compact"><p>{archived ? "No archived goals." : "No savings goals yet."}</p></Card> : <div className="finance-budget-list">{visible.map((goal) => {
      const progress = savingsProgress(goal.savedSen, goal.targetSen);
      const history = contributions.filter((item) => item.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date));
      return <Card className="finance-budget-row" key={goal.id}>
        <div className="finance-budget-row-heading"><div><strong>{goal.name}{progress.complete ? " · Complete" : ""}</strong><span>{currency(goal.savedSen)} of {currency(goal.targetSen)} · {currency(progress.remainingSen)} left</span>{goal.targetDate && <span>Target {displayDate(goal.targetDate)}</span>}</div>
          <div className="finance-category-actions">
            {!goal.archived && <Button onClick={() => { setEditor(null); setContributionGoal(goal); }} variant="secondary">Add contribution</Button>}
            <Button onClick={() => { setContributionGoal(null); setEditor({ goal }); }} variant="ghost">Edit</Button>
            {pendingAction === goal.id ? <><Button disabled={saving} onClick={() => { if (user) void run(() => setSavingsArchived(user.uid, goal.id, !goal.archived)); }} variant="ghost">Confirm</Button><Button onClick={() => setPendingAction(null)} variant="ghost">Cancel</Button></> : <Button onClick={() => setPendingAction(goal.id)} variant="ghost">{goal.archived ? "Restore" : "Archive"}</Button>}
          </div>
        </div>
        <progress aria-label={`${goal.name} savings progress`} max={goal.targetSen} value={Math.min(goal.savedSen, goal.targetSen)} />
        {history.length > 0 && <div className="finance-bill-history"><strong>Contributions</strong>{history.map((item) => <div className="finance-budget-row-heading" key={item.id}>
          <span>{displayDate(item.date)} · {currency(item.amountSen)}{item.note ? ` · ${item.note}` : ""}</span>
          {pendingAction === item.id ? <div className="finance-category-actions"><Button disabled={saving} onClick={() => { if (user) void run(() => reverseSavingsContribution(user.uid, item.id)); }} variant="ghost">Confirm reversal</Button><Button onClick={() => setPendingAction(null)} variant="ghost">Cancel</Button></div> : <Button onClick={() => setPendingAction(item.id)} variant="ghost">Reverse</Button>}
        </div>)}</div>}
      </Card>;
    })}</div>}
  </section>;
}
