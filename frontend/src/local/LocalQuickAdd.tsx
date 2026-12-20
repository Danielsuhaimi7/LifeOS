import { QuickAddDialog, type QuickAddKind } from "../components/QuickAddDialog";
import { billToday, validBillDate } from "../finance/billSchedule";
import { LocalEditor, options, type Field, type Values, amount } from "./LocalControls";
import { localId, type LocalData } from "./localModel";
import { updateLocalData } from "./localStore";

function LocalForm({ kind, data, close }: { kind: QuickAddKind; data: LocalData; close: () => void }) {
  const accounts = data.accounts.filter((item) => !item.archived).map((item) => ({ value: item.id, label: item.name }));
  const title: Field = { name: "title", label: "Title", required: true, maxLength: 160 };
  const date: Field = { name: "date", label: "Date", type: "date", required: true };
  const finance = kind === "expense" || kind === "income" || kind === "transfer";
  let fields: Field[];
  if (finance) fields = [
    { name: "amount", label: "Amount (MYR)", type: "number", required: true },
    { name: "accountId", label: "Account", type: "select", required: true, options: accounts },
    ...(kind === "transfer" ? [{ name: "toAccountId", label: "Destination", type: "select" as const, required: true, options: accounts }] :
      [{ name: "category", label: "Category", maxLength: 60 }]), date, { name: "memo", label: "Note", maxLength: 1000 },
  ];
  else if (kind === "task") fields = [title, { name: "description", label: "Description", type: "textarea", maxLength: 4000 },
    { ...date, label: "Due date" }, { name: "priority", label: "Priority", type: "select", options: options(["normal", "low", "high"]) },
    { name: "repeat", label: "Repeats", type: "select", options: options(["none", "daily", "weekly", "monthly"]) }];
  else if (kind === "appointment") fields = [title, date, { name: "start", label: "Start", type: "time", required: true },
    { name: "end", label: "End", type: "time", required: true }, { name: "location", label: "Location", maxLength: 200 },
    { name: "details", label: "Details", type: "textarea", maxLength: 2000 }];
  else fields = [title, { name: "body", label: "Content", type: "textarea", maxLength: 20000 }];

  function save(values: Values) {
    const id = localId();
    if (!finance && !values.title.trim()) throw new Error("Enter a title.");
    if (kind !== "note" && !validBillDate(values.date)) throw new Error("Choose a valid date.");
    updateLocalData((draft) => {
      if (kind === "expense" || kind === "income" || kind === "transfer") {
        if (!accounts.some((item) => item.value === values.accountId)) throw new Error("Choose an active account.");
        if (kind === "transfer" && (values.accountId === values.toAccountId || !accounts.some((item) => item.value === values.toAccountId))) throw new Error("Choose a different destination account.");
        draft.transactions.push({ id, kind, amountSen: amount(values.amount), accountId: values.accountId,
          toAccountId: kind === "transfer" ? values.toAccountId : null, category: kind === "transfer" ? "" : values.category.trim(), date: values.date, memo: values.memo.trim() });
      } else if (kind === "task") {
        draft.tasks.push({ id, title: values.title.trim(), description: values.description.trim(), dueDate: values.date,
          priority: values.priority as "low" | "normal" | "high", repeat: values.repeat as "none" | "daily" | "weekly" | "monthly", done: false, anchor: values.date, index: 0 });
      } else if (kind === "appointment") {
        if (values.end <= values.start) throw new Error("End time must be after start time.");
        draft.appointments.push({ id, title: values.title.trim(), date: values.date, start: values.start, end: values.end, location: values.location.trim(), details: values.details.trim() });
      } else draft.notes.push({ id, title: values.title.trim(), body: values.body, kind: "plain", folder: "" });
    });
    close();
  }
  if (finance && !accounts.length) return <p>Add an active account in Finance before recording a transaction.</p>;
  return <LocalEditor title={`New ${kind}`} fields={fields} initial={{ date: billToday(), start: "09:00", end: "10:00" }} onSave={save} onCancel={close} />;
}

export function LocalQuickAdd({ data }: { data: LocalData }) {
  return <QuickAddDialog render={(kind, close) => <LocalForm key={kind} kind={kind} data={data} close={close} />} />;
}
