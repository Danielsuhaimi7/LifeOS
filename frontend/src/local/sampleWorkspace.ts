import { shiftDay } from "../calendar/calendarDates.ts";
import { emptyLocalData, type LocalData } from "./localModel.ts";

export function isEmptyWorkspace(data: LocalData) {
  return Object.values(data).every((value) => !Array.isArray(value) || value.length === 0);
}

export function sampleWorkspace(today: string): LocalData {
  const data = emptyLocalData();
  data.tasks = [
    { id: "sample-task-1", title: "Review weekly priorities", description: "Plan the week ahead", category: "Personal", dueDate: today, priority: "high", done: false, repeat: "none", anchor: today, index: 0 },
    { id: "sample-task-2", title: "Pick up groceries", description: "", category: "Errands", dueDate: shiftDay(today, 1), priority: "normal", done: false, repeat: "none", anchor: shiftDay(today, 1), index: 0 },
  ];
  data.appointments = [
    { id: "sample-event-1", title: "Project catch-up", date: today, start: "10:00", end: "11:00", location: "Meeting room", details: "Review current progress" },
    { id: "sample-event-2", title: "Gym session", date: shiftDay(today, 2), start: "18:00", end: "19:00", location: "Gym", details: "" },
    { id: "sample-event-3", title: "Monthly planning", date: shiftDay(today, 7), start: "09:00", end: "10:00", location: "", details: "" },
  ];
  data.notes = [{ id: "sample-note-1", title: "Weekly checklist", body: "[ ] Plan meals\n[ ] Review spending", kind: "checklist", folder: "Personal" }];
  data.accounts = [{ id: "sample-account-1", name: "Sample bank", type: "bank", openingBalanceSen: 250000, archived: false }];
  data.transactions = [
    { id: "sample-transaction-1", kind: "income", amountSen: 320000, accountId: "sample-account-1", toAccountId: null, date: today, category: "Salary", memo: "Sample salary" },
    { id: "sample-transaction-2", kind: "expense", amountSen: 2450, accountId: "sample-account-1", toAccountId: null, date: today, category: "Food & Dining", memo: "Lunch" },
    { id: "sample-transaction-3", kind: "expense", amountSen: 6500, accountId: "sample-account-1", toAccountId: null, date: shiftDay(today, -1), category: "Transport", memo: "Fuel" },
  ];
  return data;
}

export function addSampleWorkspace(data: LocalData, today: string) {
  const sample = sampleWorkspace(today);
  let added = 0;
  function append<T extends { id: string }>(existing: T[], examples: T[]) {
    const ids = new Set(existing.map((item) => item.id));
    for (const item of examples) {
      if (!ids.has(item.id)) {
        existing.push(item);
        ids.add(item.id);
        added++;
      }
    }
  }
  append(data.tasks, sample.tasks);
  append(data.appointments, sample.appointments);
  append(data.notes, sample.notes);
  append(data.accounts, sample.accounts);
  append(data.transactions, sample.transactions);
  return added;
}
