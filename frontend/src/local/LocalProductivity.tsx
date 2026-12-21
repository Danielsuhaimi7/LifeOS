import { moveChecklistItem } from "../components/checklistOrder";
import { ChecklistItemRow } from "../components/ChecklistItemRow";
import { NoteActions } from "../components/NoteActions";
import { compareCompletion, matchesTaskView, taskViews, type TaskView } from "../tasks/taskOrdering";
import { useEffect, useState } from "react";
import { Button, Card } from "../components/ui";
import { billToday, validBillDate } from "../finance/billSchedule";
import { LocalEditor, LocalEmpty, LocalHeading, LocalRow, RecordActions, dateLabel, options, removeRecord, replaceRecord, type Action, type Field, type Values } from "./LocalControls";
import { completeLocalTask, localId, type LocalAppointment, type LocalData, type LocalNote, type LocalTask } from "./localModel.ts";
import { updateLocalData } from "./localStore";
import { archivedCategory, categorySuggestions, useCatalog } from "../categories/categoryCatalog";
import { formatScheduledTime, getPreferences } from "../settings/preferences";

export type ProductivitySection = "Tasks" | "Calendar" | "Notes";
const taskFields: Field[] = [
  { name: "title", label: "Task", required: true, maxLength: 160 },
  { name: "description", label: "Description", type: "textarea", maxLength: 4000 },
  { name: "category", label: "Category (use Expiry for an expiry reminder)", maxLength: 60 },
  { name: "dueDate", label: "Due date", type: "date", required: true },
  { name: "priority", label: "Priority", type: "select", options: options(["normal", "low", "high"]) },
  { name: "repeat", label: "Repeats", type: "select", options: options(["none", "daily", "weekly", "monthly"]) },
];
const appointmentFields: Field[] = [
  { name: "title", label: "Appointment", required: true, maxLength: 160 },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "start", label: "Start", type: "time", required: true },
  { name: "end", label: "End", type: "time", required: true },
  { name: "location", label: "Location", maxLength: 200 },
  { name: "details", label: "Details", type: "textarea", maxLength: 2000 },
];
const noteFields: Field[] = [
  { name: "title", label: "Title", required: true, maxLength: 160 },
  { name: "kind", label: "Type", type: "select", options: options(["plain", "checklist"]) },
  { name: "folder", label: "Folder", maxLength: 60 },
  { name: "body", label: "Content", type: "textarea", maxLength: 20000 },
];
function title(value: string) {
  if (!value.trim()) throw new Error("Enter a title.");
  return value.trim();
}

export function LocalProductivity({ section, data, act }: { section: ProductivitySection; data: LocalData; act: Action }) {
  const catalog = useCatalog("local");
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskView>("all");
  const [noteQuery, setNoteQuery] = useState("");
  const [noteKind, setNoteKind] = useState<"all" | "plain" | "checklist">("all");
  const visibleNotes = data.notes.filter((note) => (noteKind === "all" || note.kind === noteKind) &&
    `${note.title} ${note.body} ${note.folder}`.toLowerCase().includes(noteQuery.trim().toLowerCase()));
  useEffect(() => {
    if (section === "Notes" && editing) {
      const editor = document.getElementById("local-note-editor");
      editor?.scrollIntoView({ block: "start" });
      editor?.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [section, editing]);
  function changeLocalChecklist(id: string, index: number, change: { text?: string; checked?: boolean } | null) {
    act(() => updateLocalData((draft) => {
      const note = draft.notes.find((item) => item.id === id);
      if (!note) return;
      const lines = note.body ? note.body.split("\n") : [];
      const items = lines.map((line) => {
        const match = line.match(/^(?:- )?\[([x ])\] ?(.*)$/i);
        return match ? { checked: match[1].toLowerCase() === "x", text: match[2] } : { checked: false, text: line };
      });
      if (!items[index]) return;
      if (change === null) items.splice(index, 1);
      else items[index] = { ...items[index], ...change };
      const prefix = lines[0]?.startsWith("- ") ? "- " : "";
      const ordered = change?.checked === undefined ? items : moveChecklistItem(items, index, change.checked);
      note.body = ordered.map((item) => prefix + "[" + (item.checked ? "x" : " ") + "] " + item.text).join("\n");
    }));
  }
  const today = billToday();
  const singular = section === "Tasks" ? "task" : section === "Calendar" ? "appointment" : "note";
  const task = section === "Tasks" ? data.tasks.find((item) => item.id === editing) : undefined;
  const appointment = section === "Calendar" ? data.appointments.find((item) => item.id === editing) : undefined;
  const note = section === "Notes" ? data.notes.find((item) => item.id === editing) : undefined;
  function save(values: Values) {
    const id = editing === "new" ? localId() : editing!;
    if (section === "Tasks") {
      if (!validBillDate(values.dueDate)) throw new Error("Choose a valid due date.");
      if (archivedCategory(catalog, "task", values.category ?? "") && (values.category ?? "").trim().toLocaleLowerCase() !== (task?.category ?? "").trim().toLocaleLowerCase()) throw new Error("Restore this category in Settings before assigning it.");
      const repeat = values.repeat as LocalTask["repeat"];
      const sameSchedule = task && task.dueDate === values.dueDate && task.repeat === repeat;
      const item: LocalTask = { id, title: title(values.title), description: (values.description ?? "").trim(), category: (values.category ?? "").trim(), dueDate: values.dueDate, priority: values.priority as LocalTask["priority"], repeat, done: task?.done ?? false, anchor: sameSchedule ? task.anchor : values.dueDate, index: sameSchedule ? task.index : 0 };
      updateLocalData((draft) => replaceRecord(draft.tasks, item));
    } else if (section === "Calendar") {
      if (!validBillDate(values.date) || values.end <= values.start) throw new Error("Choose a valid date and an end time after the start.");
      const item: LocalAppointment = { id, title: title(values.title), date: values.date, start: values.start, end: values.end, location: values.location.trim(), details: values.details.trim() };
      updateLocalData((draft) => replaceRecord(draft.appointments, item));
    } else {
      const item: LocalNote = { id, title: title(values.title), body: values.body, kind: values.kind as LocalNote["kind"], folder: values.folder.trim() };
      updateLocalData((draft) => replaceRecord(draft.notes, item));
    }
    setEditing(null);
  }
  const initial: Values = task ? { ...task } as unknown as Values : appointment ? { ...appointment } : note ? { ...note } : section === "Tasks" ? { dueDate: today, priority: "normal", repeat: "none" } : section === "Calendar" ? { date: today, start: "09:00", end: "10:00" } : { kind: "plain" };
  return <div className={section === "Tasks" ? "tasks-page" : section === "Calendar" ? "calendar-page" : "notes-page"}>
    <LocalHeading eyebrow="YOUR PERSONAL SPACE" title={section} description={section === "Tasks" ? "Organize tasks and recurring commitments." : section === "Calendar" ? "Plan appointments and see your schedule." : "Keep notes and checklists together."}
      action={<Button onClick={() => setEditing("new")} variant="primary">＋ Add {singular}</Button>} />
    {editing && <div id={section === "Notes" ? "local-note-editor" : undefined}><LocalEditor key={editing} title={`${editing === "new" ? "Add" : "Edit"} ${singular}`} fields={section === "Tasks" ? taskFields.map((field) => field.name === "category" ? { ...field, suggestions: categorySuggestions(catalog, "task") } : field) : section === "Calendar" ? appointmentFields : noteFields} initial={initial} onSave={save} onCancel={() => setEditing(null)} /></div>}
    {section === "Tasks" && <div className="finance-category-actions">{taskViews.map((item) => <Button key={item.id} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} variant={filter === item.id ? "secondary" : "ghost"}>{item.label}</Button>)}</div>}
    {section === "Notes" && <div className="ledger-filters">
      <label className="task-field"><span>Search notes</span><input value={noteQuery} onChange={(event) => setNoteQuery(event.target.value)} /></label>
      <label className="task-field"><span>Note type</span><select value={noteKind} onChange={(event) => setNoteKind(event.target.value as typeof noteKind)}><option value="all">All notes</option><option value="plain">Plain text</option><option value="checklist">Checklists</option></select></label>
    </div>}
    <div className="preview-cards">
      {section === "Tasks" && (data.tasks.filter((item) => matchesTaskView(filter, item.done, item.dueDate, today)).sort((a, b) => compareCompletion(a.done, b.done) || a.dueDate.localeCompare(b.dueDate)).map((item) =>
        <LocalRow key={item.id} className={item.done ? "local-task-complete" : ""} title={item.title} detail={`${dateLabel(item.dueDate)} · ${item.priority} · ${item.done ? "Completed" : "Open"}${item.repeat !== "none" ? ` · ${item.repeat}` : ""}`}>
          {!item.done && <Button onClick={() => act(() => updateLocalData((draft) => completeLocalTask(draft, item.id, localId())))} className="task-action-complete" variant="secondary">Complete</Button>}
          {item.done && item.repeat === "none" && <Button onClick={() => act(() => updateLocalData((draft) => { const found = draft.tasks.find((entry) => entry.id === item.id); if (found) found.done = false; }))} className="task-action-reopen" variant="secondary">Reopen</Button>}
          <RecordActions onEdit={() => setEditing(item.id)} onDelete={() => act(() => updateLocalData((draft) => removeRecord(draft.tasks, item.id)))} />
        </LocalRow>))}
      {section === "Tasks" && !data.tasks.filter((item) => matchesTaskView(filter, item.done, item.dueDate, today)).length && <LocalEmpty>No tasks in this view yet.</LocalEmpty>}
      {section === "Calendar" && (data.appointments.length ? [...data.appointments].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).map((item) =>
        <LocalRow key={item.id} title={item.title} detail={`${dateLabel(item.date)} · ${formatScheduledTime(item.date, item.start)} – ${formatScheduledTime(item.date, item.end)} · ${getPreferences().displayTimeZone}${item.location ? ` · ${item.location}` : ""}`}>
          <RecordActions onEdit={() => setEditing(item.id)} onDelete={() => act(() => updateLocalData((draft) => removeRecord(draft.appointments, item.id)))} />
        </LocalRow>) : <LocalEmpty>No appointments yet.</LocalEmpty>)}
      {section === "Notes" && (visibleNotes.length ? visibleNotes.map((item) => <Card className="finance-budget-row local-record-card" key={item.id}>
        <div className="finance-budget-row-heading"><div><button type="button" className="local-note-title" onClick={() => setEditing(item.id)}>{item.title || "Untitled note"}</button><span>{item.kind}{item.folder ? ` · ${item.folder}` : ""}</span></div><div className="finance-category-actions"><NoteActions title={item.title || "Untitled note"} onDelete={() => act(() => { updateLocalData((draft) => removeRecord(draft.notes, item.id)); if (editing === item.id) setEditing(null); })} /></div></div>
        {item.kind === "plain" ? <p className="local-note-body">{item.body}</p> : item.body && item.body.split("\n").map((line, index) => {
          const match = line.match(/^(?:- )?\[([x ])\] ?(.*)$/i);
          return <ChecklistItemRow key={index} text={match ? match[2] : line} checked={match?.[1].toLowerCase() === "x"}
            onChange={(change) => changeLocalChecklist(item.id, index, change)} onDelete={() => changeLocalChecklist(item.id, index, null)} />;
        })}
      </Card>) : <LocalEmpty>No notes yet.</LocalEmpty>)}
    </div>
  </div>;
}
