import { firstUnpaidBillOccurrence, validBillDate, type BillFrequency } from "../finance/billSchedule.ts";

export type NotificationTarget = "tasks" | "calendar" | "finance";
export type NotificationEvent = { id: string; title: string; detail: string; target: NotificationTarget; date: string };
export type InboxItem = NotificationEvent & { createdAt: string; readAt: string | null };
export type NotificationSources = {
  tasks: { id: string; title: string; date: string; done: boolean; category?: string | null }[];
  appointments: { id: string; title: string; date: string }[];
  bills: { id: string; name: string; dueDate: string; frequency: BillFrequency; archived: boolean }[];
  billPayments: { billId: string; dueDate: string }[];
  loans: { id: string; name: string; nextDueDate: string; outstandingPrincipalSen: number; archived: boolean }[];
};

export function daysBetween(from: string, to: string) {
  if (!validBillDate(from) || !validBillDate(to)) return NaN;
  return (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000;
}

export function notificationEvents(sources: NotificationSources, today: string): NotificationEvent[] {
  const events: NotificationEvent[] = [];
  function add(type: string, id: string, date: string, title: string, detail: string, target: NotificationTarget) {
    events.push({ id: `${type}:${id}:${date}`, title, detail, target, date });
  }
  for (const task of sources.tasks) {
    const days = daysBetween(today, task.date);
    if (task.done) continue;
    if (task.category?.trim().toLowerCase() === "expiry") {
      if (days <= 3) add("expiry", task.id, task.date, days < 0 ? "Expired" : days === 0 ? "Expires today" : "Expiry soon", task.title, "tasks");
    } else if (days <= 0) {
      add("task", task.id, task.date, days < 0 ? "Task overdue" : "Task due today", task.title, "tasks");
    }
  }
  for (const appointment of sources.appointments) {
    if (appointment.date === today) add("appointment", appointment.id, appointment.date, "Appointment today", appointment.title, "calendar");
  }
  for (const bill of sources.bills) {
    if (bill.archived) continue;
    const paid = new Set(sources.billPayments.filter((payment) => payment.billId === bill.id).map((payment) => payment.dueDate));
    const occurrence = firstUnpaidBillOccurrence(bill.dueDate, bill.frequency, paid);
    if (!occurrence) continue;
    const days = daysBetween(today, occurrence.date);
    if (days <= 3) add("bill", bill.id, occurrence.date, days < 0 ? "Bill overdue" : days === 0 ? "Bill due today" : "Bill due soon", bill.name, "finance");
  }
  for (const loan of sources.loans) {
    const days = daysBetween(today, loan.nextDueDate);
    if (!loan.archived && loan.outstandingPrincipalSen > 0 && days <= 3)
      add("loan", loan.id, loan.nextDueDate, days < 0 ? "Loan payment overdue" : days === 0 ? "Loan payment due today" : "Loan payment due soon", loan.name, "finance");
  }
  return events;
}

export function mergeInbox(history: InboxItem[], events: NotificationEvent[], now: string): InboxItem[] {
  const incoming = new Map<string, NotificationEvent>();
  for (const event of events) if (!incoming.has(event.id)) incoming.set(event.id, event);
  const known = new Set<string>();
  let changed = false;
  const existing = history.filter((item) => {
    if (known.has(item.id)) { changed = true; return false; }
    known.add(item.id);
    return true;
  }).map((item) => {
    const event = incoming.get(item.id);
    if (!event || (item.title === event.title && item.detail === event.detail && item.target === event.target && item.date === event.date)) return item;
    changed = true;
    return { ...item, ...event };
  });
  const added: InboxItem[] = [];
  for (const event of incoming.values()) {
    if (!known.has(event.id)) { known.add(event.id); added.push({ ...event, createdAt: now, readAt: null }); }
  }
  return added.length || changed ? [...added, ...existing] : history;
}
