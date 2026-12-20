import { useEffect, useState } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { QuickAddDialog, QuickNoteEditor, type QuickAddKind } from "./QuickAddDialog";
import { TaskEditor } from "../tasks/TasksPage";
import { createTask, ensureUserProfile, subscribeToTasks, type LifeTask } from "../tasks/taskRepository";
import { AppointmentEditor } from "../calendar/CalendarPage";
import { saveAppointment, subscribeToAppointments, type Appointment } from "../calendar/calendarRepository";
import { createNote } from "../notes/notesRepository";
import { TransactionEditor } from "../finance/FinancePage";
import { subscribeToAccounts, type LifeAccount } from "../finance/accountRepository";
import { createTransaction, subscribeToCategories, type LifeCategory } from "../finance/transactionRepository";
import { billToday } from "../finance/billSchedule";

function ConnectedForm({ kind, close }: { kind: QuickAddKind; close: () => void }) {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<LifeAccount[]>([]);
  const [categories, setCategories] = useState<LifeCategory[]>([]);
  const [tasks, setTasks] = useState<LifeTask[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(kind === "expense" || kind === "income" || kind === "transfer" || kind === "appointment");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const finance = kind === "expense" || kind === "income" || kind === "transfer";
  useEffect(() => {
    if (!user || (!finance && kind !== "appointment")) { setLoading(false); return; }
    const loaded = new Set<string>();
    const mark = (key: string) => { loaded.add(key); if (loaded.size === 2) setLoading(false); };
    const fail = (key: string) => { setError("Could not load all form options."); mark(key); };
    const stops = finance ? [
      subscribeToAccounts(user.uid, (items) => { setAccounts(items); mark("accounts"); }, () => fail("accounts")),
      subscribeToCategories(user.uid, (items) => { setCategories(items); mark("categories"); }, () => fail("categories")),
    ] : [
      subscribeToTasks(user.uid, (items) => { setTasks(items); mark("tasks"); }, () => fail("tasks")),
      subscribeToAppointments(user.uid, (items) => { setAppointments(items); mark("appointments"); }, () => fail("appointments")),
    ];
    return () => stops.forEach((stop) => stop());
  }, [user, kind, finance]);
  async function save(operation: (uid: string) => Promise<unknown>) {
    if (!user) return;
    setSaving(true); setError("");
    try { await ensureUserProfile(user); await operation(user.uid); close(); }
    catch (value) { setError(value instanceof Error ? value.message : "Could not save this item."); }
    finally { setSaving(false); }
  }
  return <>
    {error && <p className="task-form-error" role="alert">{error}</p>}
    {loading ? <p>Loading form options…</p> :
      kind === "task" ? <TaskEditor initialTask={null} initialSeries={null} saving={saving} onCancel={close} onSave={(input) => save((uid) => createTask(uid, input))} /> :
      kind === "appointment" ? <AppointmentEditor appointment={null} day={billToday()} tasks={tasks} appointments={appointments} saving={saving} onCancel={close}
        onSave={(input) => save((uid) => saveAppointment(uid, input))} onDelete={async () => {}} /> :
      kind === "note" ? <QuickNoteEditor saving={saving} onCancel={close} onSave={(title, body) => save((uid) => createNote(uid, { title, body, kind: "plain", folderId: null, taskId: null, appointmentId: null }))} /> :
      !accounts.some((account) => !account.archived) ? <p>Add an active account in Finance before recording a transaction.</p> :
      <TransactionEditor accounts={accounts.filter((account) => !account.archived)} categories={categories} transaction={null} initialKind={kind} saving={saving} onCancel={close}
        onSave={(input) => save((uid) => createTransaction(uid, input))} />}
  </>;
}

export function ConnectedQuickAdd() {
  return <QuickAddDialog render={(kind, close) => <ConnectedForm key={kind} kind={kind} close={close} />} />;
}
