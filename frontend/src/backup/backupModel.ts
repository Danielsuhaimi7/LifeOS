import { validBillDate } from "../finance/billSchedule.ts";
import { emptyLocalData, type LocalData } from "../local/localModel.ts";
import { parsePreferences, type Preferences } from "../settings/preferences.ts";
import type { CatalogEntry } from "../categories/categoryCatalog";

export const connectedCollections = ["tasks", "taskSeries", "appointments", "notes", "noteFolders", "accounts", "categories", "budgets", "transactions", "bills", "billPayments", "loans", "loanRepayments", "savingsGoals", "savingsContributions", "assets"] as const;
export const localCollections = ["tasks", "appointments", "notes", "accounts", "transactions", "bills", "billPayments", "loans", "repayments", "goals", "contributions", "assets"] as const;
export type BackupRecord = { id: string; data: Record<string, unknown> };
export type ConnectedData = Record<typeof connectedCollections[number], BackupRecord[]>;
export type Backup = {
  format: "lifeos-backup"; version: 1; workspace: "local" | "connected"; exportedAt: string;
  data: LocalData | ConnectedData; preferences?: Preferences; catalog?: CatalogEntry[];
};

type Shape = Record<string, string>;
const loan: Shape = { name: "s", lender: "s?", originalPrincipalSen: "pos", outstandingPrincipalSen: "n", installmentSen: "pos", frequency: "weekly|monthly|yearly", nextDueDate: "date", paymentAccountId: "id?", archived: "b", scheduleAnchorDate: "~date?", scheduleIndex: "~n", lastRepaymentId: "~id?" };
const asset: Shape = { name: "s", type: "property|vehicle|investment|other", valueSen: "n", valuedOn: "date", note: "s?", archived: "b" };
const localShapes: Record<typeof localCollections[number], Shape> = {
  tasks: { title: "s", description: "s", category: "~s", dueDate: "date", priority: "low|normal|high", done: "b", repeat: "none|daily|weekly|monthly", anchor: "date", index: "n" },
  appointments: { title: "s", date: "date", start: "time", end: "time", location: "s", details: "s" },
  notes: { title: "s", body: "s", kind: "plain|checklist", folder: "s" },
  accounts: { name: "s", type: "cash|bank|investment|creditCard|other", openingBalanceSen: "int", archived: "b" },
  transactions: { kind: "income|expense|transfer", amountSen: "pos", accountId: "id", toAccountId: "id?", date: "date", category: "s", memo: "s", linked: "~bill|loan" },
  bills: { name: "s", amountSen: "pos", dueDate: "date", frequency: "once|weekly|monthly|yearly", category: "s", archived: "b" },
  billPayments: { billId: "id", dueDate: "date", transactionId: "id" },
  loans: loan,
  repayments: { loanId: "id", transactionId: "id", amountSen: "pos", principalSen: "n", date: "date", previousLoan: "loan" },
  goals: { name: "s", targetSen: "pos", targetDate: "date?", savedSen: "n", archived: "b" },
  contributions: { goalId: "id", amountSen: "pos", date: "date", note: "s" },
  assets: asset,
};
const stamps: Shape = { createdAt: "ts", updatedAt: "ts" };
const connectedShapes: Record<typeof connectedCollections[number], Shape> = {
  tasks: { title: "s", description: "s?", category: "s?", status: "todo|inProgress|done|cancelled", priority: "low|normal|high", dueAt: "ts?", completedAt: "ts?", recurrenceId: "id?", occurrenceDate: "date?", ...stamps },
  taskSeries: { title: "s", description: "s?", category: "s?", priority: "low|normal|high", frequency: "daily|weekly|monthly", interval: "pos", startDate: "date", endDate: "date?", anchorDay: "n", anchorWeekday: "n", currentOccurrenceId: "id?", active: "b", ...stamps },
  appointments: { title: "s", details: "s?", location: "s?", startAt: "ts", endAt: "ts", allDay: "b", timeZone: "Asia/Kuala_Lumpur", taskId: "id?", ...stamps },
  notes: { title: "s", body: "s", kind: "plain|checklist", folderId: "id?", taskId: "id?", appointmentId: "id?", ...stamps },
  noteFolders: { name: "s", ...stamps },
  accounts: { name: "s", type: "cash|bank|investment|creditCard|other", currency: "MYR", openingBalanceSen: "int", archived: "b", ...stamps },
  categories: { name: "s", kind: "income|expense", colorKey: "s?", archived: "b", ...stamps },
  budgets: { categoryId: "id", monthKey: "month", amountSen: "pos", ...stamps },
  transactions: { kind: "income|expense|transfer", amountSen: "pos", occurredAt: "ts", accountId: "id", toAccountId: "id?", categoryId: "id?", memo: "s?", billPaymentId: "~id", loanRepaymentId: "~id", ...stamps },
  bills: { name: "s", amountSen: "pos", dueDate: "date", frequency: "once|weekly|monthly|yearly", categoryId: "id?", notes: "s?", archived: "b", hasPayments: "~b", ...stamps },
  billPayments: { billId: "id", dueDate: "date", paymentDate: "date", amountSen: "pos", accountId: "id", transactionId: "id", createdAt: "ts" },
  loans: { ...loan, ...stamps, hasRepayments: "~b" },
  loanRepayments: { loanId: "id", dueDate: "date", paymentDate: "date", amountSen: "pos", principalSen: "n", interestSen: "n", accountId: "id", transactionId: "id", previousRepaymentId: "id?", anchorDate: "date", scheduleIndex: "n", createdAt: "ts" },
  savingsGoals: { name: "s", targetSen: "pos", targetDate: "date?", savedSen: "n", archived: "b", ...stamps },
  savingsContributions: { goalId: "id", amountSen: "pos", date: "date", note: "s?", createdAt: "ts" },
  assets: { ...asset, ...stamps },
};
export function validId(value: unknown): value is string { return typeof value === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(value); }
export function isTimestamp(value: unknown): value is { $timestamp: [number, number] } {
  if (!value || typeof value !== "object") return false;
  const stamp = (value as { $timestamp?: unknown }).$timestamp;
  return Array.isArray(stamp) && stamp.length === 2 && Number.isSafeInteger(stamp[0]) &&
    stamp[0] >= -62135596800 && stamp[0] <= 253402300799 && Number.isInteger(stamp[1]) && stamp[1] >= 0 && stamp[1] < 1e9;
}
function matches(value: unknown, spec: string): boolean {
  if (spec.startsWith("~")) return value === undefined || matches(value, spec.slice(1));
  if (spec.endsWith("?")) return value === null || matches(value, spec.slice(0, -1));
  switch (spec) {
    case "s": return typeof value === "string" && value.length <= 20000;
    case "id": return validId(value);
    case "date": return typeof value === "string" && validBillDate(value);
    case "month": return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
    case "time": return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    case "b": return typeof value === "boolean";
    case "int": return Number.isSafeInteger(value) && Math.abs(Number(value)) <= 9999999999;
    case "n": return Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= 9999999999;
    case "pos": return matches(value, "n") && Number(value) > 0;
    case "ts": return isTimestamp(value);
    case "loan": return matchesShape(value, loan, true);
    default: return typeof value === "string" && spec.split("|").includes(value);
  }
}
function matchesShape(value: unknown, shape: Shape, allowId = false): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const limits: Record<string, number> = { name: 80, title: 160, category: 60, description: 4000, memo: 1000, location: 200, details: 2000, lender: 80, colorKey: 32 };
  return Object.entries(shape).every(([key, spec]) => matches(record[key], spec)) &&
    Object.entries(limits).every(([key, limit]) => typeof record[key] !== "string" || (record[key] as string).length <= limit) &&
    Object.keys(record).every((key) => Object.hasOwn(shape, key) || (allowId && key === "id"));
}
function validateRows(rows: unknown, shape: Shape, connected: boolean): boolean {
  if (!Array.isArray(rows)) return false;
  const ids = new Set<string>();
  for (const row of rows) {
    if (!row || !validId(row.id) || ids.has(row.id) || !matchesShape(connected ? row.data : row, shape, !connected)) return false;
    ids.add(row.id);
  }
  return true;
}
export function validateLocalData(value: unknown): value is LocalData {
  if (!value || typeof value !== "object" || (value as LocalData).version !== 1) return false;
  const data = value as LocalData;
  if (!localCollections.every((key) => validateRows(data[key], localShapes[key], false))) return false;
  const has = (rows: { id: string }[], id: string | null | undefined) => !id || rows.some((row) => row.id === id);
  return data.transactions.every((t) => has(data.accounts, t.accountId) && has(data.accounts, t.toAccountId) &&
      (t.kind !== "transfer" || (!!t.toAccountId && t.accountId !== t.toAccountId))) &&
    data.billPayments.every((p) => has(data.bills, p.billId) && data.transactions.some((t) => t.id === p.transactionId && t.kind === "expense" && t.linked === "bill")) &&
    data.repayments.every((p) => has(data.loans, p.loanId) && p.principalSen <= p.amountSen &&
      data.transactions.some((t) => t.id === p.transactionId && t.kind === "expense" && t.linked === "loan" && t.amountSen === p.amountSen)) &&
    data.contributions.every((c) => has(data.goals, c.goalId)) &&
    data.goals.every((goal) => goal.savedSen === data.contributions.filter((c) => c.goalId === goal.id).reduce((sum, c) => sum + c.amountSen, 0)) &&
    data.loans.every((l) => l.outstandingPrincipalSen <= l.originalPrincipalSen && has(data.accounts, l.paymentAccountId)) &&
    data.appointments.every((a) => a.end > a.start);
}
export function validateConnectedData(value: unknown): value is ConnectedData {
  if (!value || typeof value !== "object") return false;
  const data = value as ConnectedData;
  if (!connectedCollections.every((key) => validateRows(data[key], connectedShapes[key], true))) return false;
  const refs: Partial<Record<typeof connectedCollections[number], Record<string, typeof connectedCollections[number]>>> = {
    tasks: { recurrenceId: "taskSeries" }, taskSeries: { currentOccurrenceId: "tasks" },
    appointments: { taskId: "tasks" }, notes: { folderId: "noteFolders", taskId: "tasks", appointmentId: "appointments" },
    budgets: { categoryId: "categories" }, transactions: { accountId: "accounts", toAccountId: "accounts", categoryId: "categories", billPaymentId: "billPayments", loanRepaymentId: "loanRepayments" },
    bills: { categoryId: "categories" }, billPayments: { billId: "bills", accountId: "accounts", transactionId: "transactions" },
    loans: { paymentAccountId: "accounts", lastRepaymentId: "loanRepayments" },
    loanRepayments: { loanId: "loans", accountId: "accounts", transactionId: "transactions", previousRepaymentId: "loanRepayments" },
    savingsContributions: { goalId: "savingsGoals" },
  };
  const linksValid = connectedCollections.every((key) => data[key].every((row) => Object.entries(refs[key] ?? {}).every(([field, target]) => {
    const id = row.data[field];
    return id == null || data[target].some((item) => item.id === id);
  })));
  if (!linksValid) return false;
  const find = (key: typeof connectedCollections[number], id: unknown) => data[key].find((item) => item.id === id)?.data;
  return data.transactions.every(({ data: t }) =>
    (t.kind === "transfer" ? !!t.toAccountId && t.toAccountId !== t.accountId && !t.categoryId : !t.toAccountId) &&
    (!t.categoryId || find("categories", t.categoryId)?.kind === t.kind)) &&
    data.budgets.every(({ data: b }) => find("categories", b.categoryId)?.kind === "expense") &&
    data.bills.every(({ data: b }) => !b.categoryId || find("categories", b.categoryId)?.kind === "expense") &&
    data.loans.every(({ data: l }) => Number(l.outstandingPrincipalSen) <= Number(l.originalPrincipalSen)) &&
    data.loanRepayments.every(({ data: r }) => Number(r.principalSen) + Number(r.interestSen) === r.amountSen &&
      find("transactions", r.transactionId)?.loanRepaymentId === data.loanRepayments.find((item) => item.data === r)?.id) &&
    data.billPayments.every(({ id, data: p }) => find("transactions", p.transactionId)?.billPaymentId === id) &&
    data.savingsGoals.every(({ id, data: g }) => g.savedSen === data.savingsContributions.filter((c) => c.data.goalId === id).reduce((sum, c) => sum + Number(c.data.amountSen), 0));
}
export function parseBackup(raw: unknown, workspace: Backup["workspace"]): Backup {
  let value = raw as Partial<Backup> | null;
  // Earlier local exports contained the workspace directly
  if (workspace === "local" && value && typeof value === "object" && !("format" in value) && (value as unknown as LocalData).version === 1) {
    const legacy = value as unknown as LocalData;
    value = { format: "lifeos-backup", version: 1, workspace, exportedAt: "", data: { ...emptyLocalData(), ...legacy } };
  }
  if (!value || value.format !== "lifeos-backup" || value.version !== 1 || value.workspace !== workspace ||
    typeof value.exportedAt !== "string" || !(workspace === "local" ? validateLocalData(value.data) : validateConnectedData(value.data)))
    throw new Error("This backup is invalid, incomplete or belongs to a different workspace.");
  if (value.catalog && (!Array.isArray(value.catalog) || value.catalog.some((entry) => !entry ||
    !["task", "income", "expense"].includes(entry.kind) || typeof entry.name !== "string" ||
    !entry.name.trim() || entry.name.length > 60 || typeof entry.archived !== "boolean")))
    throw new Error("The backup contains an invalid category list.");
  return { ...value, preferences: value.preferences ? parsePreferences(value.preferences) : undefined } as Backup;
}
export function mergeLocalData(current: LocalData, incoming: LocalData): LocalData {
  const result = structuredClone(current);
  for (const key of localCollections) {
    const existing = result[key] as { id: string }[];
    const ids = new Map(existing.map((item) => [item.id, item]));
    for (const item of incoming[key]) {
      const match = ids.get(item.id);
      if (match && JSON.stringify(match) !== JSON.stringify(item)) throw new Error("A record with the same ID has different contents. No records were restored.");
      if (!match) { existing.push(structuredClone(item)); ids.set(item.id, item); }
    }
  }
  if (!validateLocalData(result)) throw new Error("The merged records have incomplete links. No records were restored.");
  return result;
}
