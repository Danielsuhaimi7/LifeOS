import { useEffect, useMemo, useState, type ReactNode } from "react";
import { dateInputValue, subscribeToTasks, type LifeTask } from "../tasks/taskRepository";
import { subscribeToAppointments, type Appointment } from "../calendar/calendarRepository";
import { subscribeToBills, type LifeBill } from "../finance/billRepository";
import { subscribeToBillPayments, type BillPayment } from "../finance/billPaymentRepository";
import { subscribeToLoans, type LifeLoan } from "../finance/loanRepository";
import { NotificationProvider } from "./NotificationProvider";
import type { NotificationSources } from "./notificationModel";

export function ConnectedNotifications({ userId, children }: { userId: string; children: ReactNode }) {
  const [tasks, setTasks] = useState<LifeTask[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [bills, setBills] = useState<LifeBill[]>([]);
  const [payments, setPayments] = useState<BillPayment[]>([]);
  const [loans, setLoans] = useState<LifeLoan[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setReady(false); setFailed(new Set());
    const loaded = new Set<string>();
    const mark = (key: string) => { loaded.add(key); if (loaded.size === 5) setReady(true); };
    const fail = (key: string) => { setFailed((previous) => new Set([...previous, key])); mark(key); };
    const stops = [
      subscribeToTasks(userId, (items) => { setTasks(items); mark("tasks"); }, () => fail("tasks")),
      subscribeToAppointments(userId, (items) => { setAppointments(items); mark("appointments"); }, () => fail("appointments")),
      subscribeToBills(userId, (items) => { setBills(items); mark("bills"); }, () => fail("bills")),
      subscribeToBillPayments(userId, (items) => { setPayments(items); mark("payments"); }, () => fail("payments")),
      subscribeToLoans(userId, (items) => { setLoans(items); mark("loans"); }, () => fail("loans")),
    ];
    return () => stops.forEach((stop) => stop());
  }, [userId]);
  const sources = useMemo<NotificationSources | null>(() => ready ? {
    tasks: failed.has("tasks") ? [] : tasks.map((item) => ({ id: item.id, title: item.title, date: dateInputValue(item.dueAt), done: item.status === "done" || item.status === "cancelled", category: item.category })),
    appointments: failed.has("appointments") ? [] : appointments.map((item) => ({ id: item.id, title: item.title, date: dateInputValue(item.startAt) })),
    bills: failed.has("bills") || failed.has("payments") ? [] : bills, billPayments: payments, loans: failed.has("loans") ? [] : loans,
  } : null, [ready, failed, tasks, appointments, bills, payments, loans]);
  return <NotificationProvider sources={sources} sourceError={failed.size > 0} storageKey={`lifeos-inbox-v1:${userId}`}>{children}</NotificationProvider>;
}
