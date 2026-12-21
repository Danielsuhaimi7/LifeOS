import { formatScheduledTime, getPreferences } from "../settings/preferences";
import { useEffect, useMemo, useState } from "react";
import { Button, Card } from "../components/ui";
import { availableFunds, FinanceHomePanel, RecentTransactions, type FinanceDestination } from "../finance/FinanceHomePanel";
import type { LedgerEntry, LedgerKind } from "../finance/transactionSummary";
import { billToday } from "../finance/billSchedule";
import { LocalFinance } from "./LocalFinance";
import { LocalQuickAdd } from "./LocalQuickAdd";
import { NotificationProvider, useNotifications } from "../notifications/NotificationProvider";
import { NotificationBell, NotificationCentre } from "../notifications/NotificationCentre";
import type { NotificationSources } from "../notifications/notificationModel";
import { PreferencesEditor } from "../settings/PreferencesEditor";
import { LocalCategorySettings } from "../categories/LocalCategorySettings";
import { usePreferenceTheme } from "../settings/usePreferences";
import { LocalProductivity, type ProductivitySection } from "./LocalProductivity";
import { LocalEmpty, LocalHeading, LocalRow, dateLabel, money } from "./LocalControls";
import { emptyLocalData, type LocalData } from "./localModel.ts";
import { isLocalData, localLoadError, migrateLocalData, rawLocalData, replaceLocalData, useLocalData } from "./localStore";

const sections = ["Home", "Tasks", "Calendar", "Notes", "Finance", "Search", "Notifications", "Settings"] as const;
type Section = typeof sections[number];
function route(): Section {
  const name = decodeURIComponent(window.location.hash.slice(1));
  return sections.find((item) => item.toLowerCase() === name.toLowerCase()) ?? "Home";
}
function navigate(section: Section) { window.location.hash = section === "Home" ? "" : section.toLowerCase(); }

function Home({ data, onFinance }: { data: LocalData; onFinance: (target: FinanceDestination | LedgerKind | "transactions") => void }) {
  const today = billToday();
  const tasks = data.tasks.filter((item) => !item.done && item.dueDate === today);
  const appointments = data.appointments.filter((item) => item.date === today);
  const overdue = data.tasks.filter((item) => !item.done && item.dueDate < today);
  const month = today.slice(0, 7);
  const income = data.transactions.filter((item) => item.kind === "income" && item.date.startsWith(month)).reduce((sum, item) => sum + item.amountSen, 0);
  const expenses = data.transactions.filter((item) => item.kind === "expense" && item.date.startsWith(month)).reduce((sum, item) => sum + item.amountSen, 0);
  const ledger: LedgerEntry[] = data.transactions.map((item) => ({
    id: item.id, kind: item.kind, amountSen: item.amountSen, date: item.date, category: item.category || item.kind,
    account: data.accounts.find((account) => account.id === item.accountId)?.name ?? "Archived account",
    memo: item.memo, linked: Boolean(item.linked),
  }));
  const day = new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return <div className="dashboard-page">
    <LocalHeading eyebrow={day.toUpperCase()} title="Your day." description="Your day, at a glance." />
    <section className="dashboard-summary">{[["✓", "Tasks today", tasks.length], ["◷", "Appointments today", appointments.length], ["↗", "Overdue tasks", overdue.length]].map(([icon, label, count]) => <Card className="dashboard-summary-card" key={label}><span className="dashboard-summary-icon">{icon}</span><div><span>{label}</span><strong>{count}</strong><small>Local workspace</small></div></Card>)}</section>
    <FinanceHomePanel available={availableFunds(data.accounts, data.transactions)} income={income} expense={expenses}
      accounts={data.accounts} transactions={data.transactions} onSection={onFinance} onFinance={() => navigate("Finance")} />
    <div className="dashboard-content-grid"><section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">A GOOD PLACE TO START</p><h2>Today’s tasks</h2></div><Button onClick={() => navigate("Tasks")} variant="ghost">View all</Button></div>
      {tasks.length ? <Card className="dashboard-task-list" padding="compact">{tasks.map((task) => <div className="dashboard-task-row" key={task.id}><span>○</span><div><strong>{task.title}</strong><span>{task.priority}</span></div></div>)}</Card> : <LocalEmpty>No tasks due today. Add one from Tasks.</LocalEmpty>}
    </section><section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">MAKE SPACE FOR WHAT MATTERS</p><h2>Coming up</h2></div><Button onClick={() => navigate("Calendar")} variant="ghost">Calendar</Button></div>
      {data.appointments.length ? <div className="dashboard-appointment-list">{[...data.appointments].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 5).map((item) => <Card className="dashboard-appointment" padding="compact" key={item.id}><div className="dashboard-appointment-date"><strong>{item.date.slice(8)}</strong><span>{item.date.slice(5, 7)}</span></div><div><strong>{item.title}</strong><span>{dateLabel(item.date)} · {formatScheduledTime(item.date, item.start)} · {getPreferences().displayTimeZone}</span></div></Card>)}</div> : <LocalEmpty>No appointments yet.</LocalEmpty>}
    </section></div>
    <RecentTransactions entries={ledger} onOpen={() => onFinance("transactions")} />
  </div>;
}

function Search({ data }: { data: LocalData }) {
  const [query, setQuery] = useState("");
  const entries: { title: string; section: Section; detail: string }[] = [
    ...data.tasks.map((item) => ({ title: item.title, section: "Tasks" as const, detail: dateLabel(item.dueDate) })),
    ...data.appointments.map((item) => ({ title: item.title, section: "Calendar" as const, detail: dateLabel(item.date) })),
    ...data.notes.map((item) => ({ title: item.title, section: "Notes" as const, detail: item.body })),
    ...data.accounts.map((item) => ({ title: item.name, section: "Finance" as const, detail: item.type })),
    ...data.bills.map((item) => ({ title: item.name, section: "Finance" as const, detail: dateLabel(item.dueDate) })),
    ...data.loans.map((item) => ({ title: item.name, section: "Finance" as const, detail: "Loan" })),
    ...data.goals.map((item) => ({ title: item.name, section: "Finance" as const, detail: "Savings goal" })),
    ...data.assets.map((item) => ({ title: item.name, section: "Finance" as const, detail: "Asset" })),
    ...data.transactions.map((item) => ({ title: item.category || item.memo || item.kind, section: "Finance" as const, detail: `${dateLabel(item.date)} · ${money(item.amountSen)}` })),
  ];
  const results = query.trim() ? entries.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase())) : [];
  return <div><LocalHeading eyebrow="FIND YOUR RECORDS" title="Search" description="Search this local workspace." />
    <label className="task-field"><span>Search</span><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks, notes and finance" /></label>
    <div className="preview-cards">{results.map((item, index) => <LocalRow key={index} title={item.title} detail={`${item.section} · ${item.detail.slice(0, 100)}`}><Button onClick={() => navigate(item.section)} variant="ghost">Open section</Button></LocalRow>)}
      {query.trim() && !results.length && <LocalEmpty>No matching records.</LocalEmpty>}
    </div>
  </div>;
}

function Settings({ act, data }: { act: (operation: () => void) => void; data: LocalData }) {
  const { clearHistory } = useNotifications();
  function exportData() {
    act(() => {
      const url = URL.createObjectURL(new Blob([rawLocalData()], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "lifeos-local-workspace.json"; link.click(); URL.revokeObjectURL(url);
    });
  }
  async function importData(file?: File) {
    if (!file) return;
    try {
      const parsed = migrateLocalData(JSON.parse(await file.text()));
      if (!isLocalData(parsed)) throw new Error("This is not a recognized LifeOS workspace file.");
      if (window.confirm("Replace all local workspace records with this file?")) replaceLocalData(parsed);
    } catch (error) { window.alert(error instanceof Error ? error.message : "Could not import the file."); }
  }
  return <div><LocalHeading eyebrow="WORKSPACE SETTINGS" title="Settings" description="Manage your local test workspace." />
    <Card className="finance-bill-editor"><h2>Local data</h2><p className="text-body">Records are stored in this browser on this PC. Export a copy before clearing browser data.</p>
      <div className="finance-category-actions"><Button onClick={exportData} variant="secondary">Export JSON</Button>
        <label className="local-file-button button button--secondary">Import JSON<input type="file" accept=".json,application/json" onChange={(event) => { void importData(event.target.files?.[0]); event.target.value = ""; }} /></label>
        <Button onClick={() => { if (window.confirm("Delete all local LifeOS test records?")) act(() => { replaceLocalData(emptyLocalData()); clearHistory(); }); }} variant="ghost">Reset local workspace</Button>
      </div>
    </Card>
    <PreferencesEditor />
    <LocalCategorySettings data={data} />
  </div>;
}

export function LocalApp() {
  usePreferenceTheme();
  const data = useLocalData();
  const sources = useMemo<NotificationSources>(() => ({
    tasks: data.tasks.map((item) => ({ id: item.id, title: item.title, date: item.dueDate, done: item.done, category: item.category })),
    appointments: data.appointments.map((item) => ({ id: item.id, title: item.title, date: item.date })),
    bills: data.bills, billPayments: data.billPayments, loans: data.loans,
  }), [data]);
  return <NotificationProvider sources={sources} storageKey="lifeos-local-inbox-v1"><LocalAppContent data={data} /></NotificationProvider>;
}

function LocalAppContent({ data }: { data: LocalData }) {
  const [section, setSection] = useState<Section>(route);
  const [error, setError] = useState("");
  const [financeTarget, setFinanceTarget] = useState<FinanceDestination | LedgerKind | "transactions" | undefined>();
  function openFinance(target: FinanceDestination | LedgerKind | "transactions") { setFinanceTarget(target); navigate("Finance"); }
  useEffect(() => {
    const change = () => { setSection(route()); setError(""); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  function act(operation: () => void) {
    try { operation(); setError(""); }
    catch (value) { setError(value instanceof Error ? value.message : "The local operation could not be completed."); }
  }
  const nav = (mobile = false) => <nav className={mobile ? "local-mobile-nav" : "sidebar-nav"} aria-label="LifeOS sections">
    {sections.map((item) => <button key={item} type="button" className={`nav-link${section === item ? " active" : ""}`} aria-current={section === item ? "page" : undefined} onClick={() => { setFinanceTarget(undefined); navigate(item); }}><span className="nav-dot" aria-hidden="true" />{item}</button>)}
  </nav>;
  return <main className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">L</span><span>LifeOS</span></div>{nav()}<p className="sidebar-note">A little more clarity, every day.</p></aside>
    <section className="content"><header className="topbar"><span className="text-eyebrow">YOUR PERSONAL SPACE</span><div className="account-actions"><span className="local-indicator">Local workspace</span><NotificationBell onOpen={() => navigate("Notifications")} /><LocalQuickAdd data={data} /></div></header>{nav(true)}
      <div className="page-content">
        {(error || localLoadError()) && <p className="tasks-error" role="alert">{error || localLoadError()}</p>}
        {section === "Home" && <Home data={data} onFinance={openFinance} />}
        {(["Tasks", "Calendar", "Notes"] as string[]).includes(section) && <LocalProductivity key={section} section={section as ProductivitySection} data={data} act={act} />}
        {section === "Finance" && <LocalFinance key={financeTarget ?? "overview"} data={data} act={act} initialTarget={financeTarget} />}
        {section === "Search" && <Search data={data} />}
        {section === "Notifications" && <NotificationCentre onOpen={(target) => navigate(target === "tasks" ? "Tasks" : target === "calendar" ? "Calendar" : "Finance")} />}
        {section === "Settings" && <Settings act={act} data={data} />}
      </div><footer className="app-footer">LifeOS · Local test workspace</footer>
    </section>
  </main>;
}
