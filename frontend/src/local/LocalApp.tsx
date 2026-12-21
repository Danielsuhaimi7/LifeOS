import { MobileNavIcon } from "../components/MobileNavIcon";
import { HomeWidgetLayout } from "../dashboard/HomeWidgetLayout";
import { HomePayments } from "../dashboard/HomePayments";
import { upcomingHomePayments } from "../dashboard/homePaymentModel";
import { HomeWidgetSettings } from "../settings/HomeWidgetSettings";
import { SettingsJump } from "../settings/SettingsJump";
import { LocalCalendar } from "./LocalCalendar";
import { addSampleWorkspace } from "./sampleWorkspace";
import { formatScheduledTime, getPreferences } from "../settings/preferences";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card } from "../components/ui";
import { FinanceHomePanel, RecentTransactions, type FinanceDestination } from "../finance/FinanceHomePanel";
import type { LedgerEntry, LedgerKind } from "../finance/transactionSummary";
import { billToday } from "../finance/billSchedule";
import { LocalFinance, type LocalFinanceTarget } from "./LocalFinance";
import { ToolsHub } from "../navigation/ToolsHub";
import type { ToolDestination } from "../navigation/toolsNavigation";
import { LocalQuickAdd } from "./LocalQuickAdd";
import { NotificationProvider, useNotifications } from "../notifications/NotificationProvider";
import { NotificationBell, NotificationCentre } from "../notifications/NotificationCentre";
import type { NotificationSources } from "../notifications/notificationModel";
import { PreferencesEditor } from "../settings/PreferencesEditor";
import { LocalCategorySettings } from "../categories/LocalCategorySettings";
import { BackupPanel } from "../backup/BackupPanel";
import { mergeLocalData, validateLocalData } from "../backup/backupModel";
import { usePreferenceTheme } from "../settings/usePreferences";
import { LocalProductivity, type ProductivitySection } from "./LocalProductivity";
import { LocalEmpty, LocalHeading, dateLabel } from "./LocalControls";
import { emptyLocalData, type LocalData } from "./localModel.ts";
import { localLoadError, rawLocalData, replaceLocalData, updateLocalData, useLocalData } from "./localStore";

const sections = ["Home", "Tasks", "Calendar", "Notes", "Finance", "Tools", "Notifications", "Settings"] as const;
type Section = typeof sections[number];
function route(): Section {
  const name = decodeURIComponent(window.location.hash.slice(1)).split("/")[0];
  return sections.find((item) => item.toLowerCase() === name.toLowerCase()) ?? "Home";
}
function financeRouteTarget(): LocalFinanceTarget | undefined {
  const [section, target] = window.location.hash.slice(1).toLowerCase().split("/");
  const targets: LocalFinanceTarget[] = ["transactions", "bills", "loans", "savings", "net-worth", "reports", "income", "expense", "transfer", "allocation"];
  return section === "finance" ? targets.find((item) => item === target) : undefined;
}
function navigate(section: Section) { window.location.hash = section === "Home" ? "" : section.toLowerCase(); }

function Home({ data, onFinance, onSample }: { data: LocalData; onFinance: (target: FinanceDestination | LedgerKind | "transactions") => void; onSample: () => boolean }) {
  const [sampleMessage, setSampleMessage] = useState("");
  const today = billToday();
  const tasks = data.tasks.filter((item) => !item.done && item.dueDate === today);
  const appointments = data.appointments.filter((item) => item.date === today);
  const weekEnd = new Date(`${today}T00:00:00Z`);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  const upcoming = data.appointments.filter((item) => item.date >= today && item.date < weekEnd.toISOString().slice(0, 10))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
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
    <div className="dashboard-local-customise"><Button variant="ghost" onClick={() => navigate("Settings")}>Customize Home</Button></div>
    <Card className="sample-prompt"><div><h2>Explore with sample data</h2><p className="text-muted">Add example tasks, appointments, notes and finances without replacing your records.</p>{sampleMessage && <p role="status">{sampleMessage}</p>}</div><Button disabled={Boolean(localLoadError())} onClick={() => { if (onSample()) setSampleMessage("Sample records added or already present. Existing records were kept."); }} variant="secondary">Load sample data</Button></Card>
    <section className="dashboard-summary">{[["✓", "Tasks today", tasks.length], ["◷", "Appointments today", appointments.length], ["↗", "Overdue tasks", overdue.length]].map(([icon, label, count]) => <Card className="dashboard-summary-card" key={label}><span className="dashboard-summary-icon">{icon}</span><div><span>{label}</span><strong>{count}</strong><small>Local workspace</small></div></Card>)}</section>
    <HomeWidgetLayout widgets={{
      finance: (<FinanceHomePanel income={income} expense={expenses}
      accounts={data.accounts} transactions={data.transactions} onSection={onFinance} onFinance={() => navigate("Finance")} />),
      tasks: (<section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">A GOOD PLACE TO START</p><h2>Today’s tasks</h2></div><Button onClick={() => navigate("Tasks")} variant="ghost">View all</Button></div>
      {tasks.length ? <Card className="dashboard-task-list" padding="compact">{tasks.map((task) => <div className="dashboard-task-row" key={task.id}><span>○</span><div><strong>{task.title}</strong><span>{task.priority}</span></div></div>)}</Card> : <LocalEmpty>No tasks due today. Add one from Tasks.</LocalEmpty>}
    </section>),
      upcoming: (<section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">MAKE SPACE FOR WHAT MATTERS</p><h2>Coming up</h2></div><Button onClick={() => navigate("Calendar")} variant="ghost">Calendar</Button></div>
      {upcoming.length ? <div className="dashboard-appointment-list">{upcoming.slice(0, 5).map((item) => <Card className="dashboard-appointment" padding="compact" key={item.id}><div className="dashboard-appointment-date"><strong>{item.date.slice(8)}</strong><span>{item.date.slice(5, 7)}</span></div><div><strong>{item.title}</strong><span>{dateLabel(item.date)} · {formatScheduledTime(item.date, item.start)} · {getPreferences().displayTimeZone}</span></div></Card>)}</div> : <LocalEmpty>No appointments in the next 7 days.</LocalEmpty>}
    </section>),
      commitments: (<HomePayments items={upcomingHomePayments(data.bills, data.billPayments, data.loans, today)} onOpen={() => navigate("Finance")} />),
      transactions: (<RecentTransactions entries={ledger} onOpen={() => onFinance("transactions")} />),
    }} />
  </div>;
}

function Settings({ act, data }: { act: (operation: () => void) => void; data: LocalData }) {
  const { clearHistory } = useNotifications();
  return <div><LocalHeading eyebrow="WORKSPACE SETTINGS" title="Settings" description="Manage your local test workspace." />
    <SettingsJump local />
    <div id="settings-backup"><BackupPanel workspace="local" scope="local" getData={() => {
      if (localLoadError()) throw new Error("Local data could not be loaded. Download the stored copy below.");
      return data;
    }} restore={(backup, replace) => {
      if (!validateLocalData(backup.data)) throw new Error("Invalid local records.");
      if (localLoadError() && !replace) throw new Error("The stored workspace could not be loaded. Download the stored copy and choose replacement to restore.");
      replaceLocalData(replace ? backup.data : mergeLocalData(data, backup.data));
      if (replace) clearHistory();
    }} /></div>
    <Card className="finance-bill-editor"><h2>Local workspace</h2>
      {localLoadError() && <Button variant="secondary" onClick={() => act(() => {
        const url = URL.createObjectURL(new Blob([rawLocalData()], { type: "application/json" }));
        const link = document.createElement("a"); link.href = url; link.download = "lifeos-local-recovery.json"; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      })}>Download stored copy</Button>}
      <Button onClick={() => { if (window.confirm("Delete all local LifeOS test records?")) act(() => { replaceLocalData(emptyLocalData()); clearHistory(); }); }} variant="ghost">Reset local workspace</Button>
    </Card>
    <div id="settings-preferences"><PreferencesEditor /></div><div id="settings-widgets"><HomeWidgetSettings /></div>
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
  const previousSection = useRef(section);
  const [error, setError] = useState("");
  useEffect(() => {
    if (previousSection.current !== section) {
      document.getElementById("main-content")?.focus();
      previousSection.current = section;
    }
  }, [section]);
  const [financeTarget, setFinanceTarget] = useState<LocalFinanceTarget | undefined>(financeRouteTarget);
  function openFinance(target: LocalFinanceTarget) { setFinanceTarget(target); window.location.hash = `finance/${target}`; }
  useEffect(() => {
    const change = () => { setSection(route()); setFinanceTarget(financeRouteTarget()); setError(""); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  function act(operation: () => void) {
    try { operation(); setError(""); return true; }
    catch (value) { setError(value instanceof Error ? value.message : "The local operation could not be completed."); return false; }
  }
  function selectSection(item: Section) {
    setFinanceTarget(undefined); navigate(item);
  }
  function openTool(item: ToolDestination) {
    if (item.local === "finance") {
      if (item.id === "expense" || item.id === "allocation" || item.id === "transactions" || item.id === "bills" || item.id === "loans" || item.id === "savings" || item.id === "net-worth" || item.id === "reports") openFinance(item.id);
    } else {
      selectSection(item.local === "notes" ? "Notes" : item.local === "notifications" ? "Notifications" : "Settings");
    }
  }
  const primarySections: Section[] = ["Home", "Tasks", "Calendar", "Finance"];
  const nav = (mobile = false) => mobile ? <>
    <nav className="local-mobile-nav" aria-label="Mobile sections">
      {primarySections.map((item) => <button key={item} type="button" className={"mobile-nav-link" + (section === item ? " active" : "")} aria-current={section === item ? "page" : undefined} onClick={() => selectSection(item)}><MobileNavIcon name={item} />{item}</button>)}
      <button type="button" className={"mobile-more-button" + (!primarySections.includes(section) ? " active" : "")} aria-current={section === "Tools" ? "page" : undefined} onClick={() => selectSection("Tools")}><MobileNavIcon name="More" />More</button>
    </nav>
  </> : <nav className="sidebar-nav" aria-label="LifeOS sections">
    {sections.map((item) => <button key={item} type="button" className={"nav-link" + (section === item ? " active" : "")} aria-current={section === item ? "page" : undefined} onClick={() => selectSection(item)}><span className="nav-dot" aria-hidden="true" />{item}</button>)}
  </nav>;
  return <main className="app-shell">
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a>
    <aside className="sidebar"><div className="brand"><span className="brand-mark">L</span><span>LifeOS</span></div>{nav()}<p className="sidebar-note">A little more clarity, every day.</p></aside>
    <section className="content"><header className="topbar"><span className="text-eyebrow">YOUR PERSONAL SPACE</span><div className="account-actions"><span className="local-indicator">Local workspace</span><NotificationBell onOpen={() => navigate("Notifications")} /><LocalQuickAdd data={data} /></div></header>{nav(true)}
      <div className="page-content" id="main-content" tabIndex={-1}>
        {(error || localLoadError()) && <p className="tasks-error" role="alert">{error || localLoadError()}</p>}
        {section === "Home" && <Home data={data} onFinance={openFinance} onSample={() => act(() => updateLocalData((draft) => { addSampleWorkspace(draft, billToday()); }))} />}
        {(["Tasks", "Notes"] as string[]).includes(section) && <LocalProductivity key={section} section={section as ProductivitySection} data={data} act={act} />}
        {section === "Calendar" && <LocalCalendar data={data} act={act} />}
        {section === "Finance" && <LocalFinance key={financeTarget ?? "overview"} data={data} act={act} initialTarget={financeTarget} />}
        {section === "Tools" && <ToolsHub local onNavigate={openTool} />}
        {section === "Notifications" && <NotificationCentre onOpen={(target) => navigate(target === "tasks" ? "Tasks" : target === "calendar" ? "Calendar" : "Finance")} />}
        {section === "Settings" && <Settings act={act} data={data} />}
      </div><footer className="app-footer">LifeOS · Local test workspace</footer>
    </section>
  </main>;
}
