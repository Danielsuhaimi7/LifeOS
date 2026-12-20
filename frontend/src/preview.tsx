import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Card } from "./components/ui/Card";
import "./design-system/tokens.css";
import "./design-system/components.css";
import "./styles.css";
import "./preview.css";

const sections = ["Home", "Tasks", "Calendar", "Notes", "Finance", "Settings"] as const;
type Section = typeof sections[number];
const samples: Record<Exclude<Section, "Home">, { eyebrow: string; description: string; rows: string[] }> = {
  Tasks: { eyebrow: "YOUR WORK", description: "Organize tasks and recurring commitments.", rows: ["Review weekly plan", "Prepare project notes", "Book a dentist appointment"] },
  Calendar: { eyebrow: "YOUR SCHEDULE", description: "See appointments and plan your week.", rows: ["Team catch-up · 10:00 AM", "Lunch appointment · 12:30 PM", "Weekly review · 4:00 PM"] },
  Notes: { eyebrow: "YOUR NOTES", description: "Keep notes and checklists together.", rows: ["Weekly planning", "Ideas for the next project", "Shopping checklist"] },
  Finance: { eyebrow: "A CLEAR VIEW OF YOUR MONEY", description: "Track accounts, bills, loans, and savings goals.", rows: ["Everyday account · RM 4,300.00", "Internet bill · RM 129.00", "Emergency fund · RM 2,400.00 of RM 5,000.00"] },
  Settings: { eyebrow: "YOUR PREFERENCES", description: "Review your regional defaults.", rows: ["Currency · MYR", "Date format · DD/MM/YYYY", "Time zone · Asia/Kuala_Lumpur"] },
};

function Preview() {
  const [section, setSection] = useState<Section>("Home");
  const [completed, setCompleted] = useState<string[]>([]);
  const today = new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  function navigation(compact = false) {
    return <nav className={compact ? "preview-mobile-nav" : "sidebar-nav"} aria-label="Preview sections">
      {sections.map((item) => <button className={`nav-link ${section === item ? "active" : ""}`} key={item} onClick={() => setSection(item)} type="button" aria-current={section === item ? "page" : undefined}><span className="nav-dot" aria-hidden="true" />{item}</button>)}
    </nav>;
  }
  return <main className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">L</span><span>LifeOS</span></div>{navigation()}<p className="sidebar-note">A little more clarity, every day.</p></aside>
    <section className="content">
      <header className="topbar"><span className="text-eyebrow">YOUR PERSONAL SPACE</span><span className="preview-label">Visual preview · Sample data</span></header>
      {navigation(true)}
      <div className="page-content">
        {section === "Home" ? <div className="dashboard-page">
          <header className="dashboard-heading"><div><p className="text-eyebrow">{today.toUpperCase()}</p><h1 className="heading-display">Good morning, Alex.</h1><p className="text-body">Your day, at a glance.</p></div><button className="button button--primary" onClick={() => setSection("Tasks")} type="button">＋ New task</button></header>
          <section className="dashboard-summary" aria-label="Today's summary">
            {[["✓", "Tasks today", String(3 - completed.length), "steps to focus on"], ["◷", "Appointments today", "2", "times set aside"], ["↗", "Overdue tasks", "0", "nothing waiting"]].map(([icon, label, value, note]) => <Card className="dashboard-summary-card" key={label}><span className="dashboard-summary-icon">{icon}</span><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></Card>)}
          </section>
          <section className="dashboard-finance-overview"><div className="dashboard-finance-heading"><div><p className="text-eyebrow">YOUR MONEY, AT A GLANCE</p><h2>Finance overview</h2><span>Sample month</span></div><button className="button button--ghost" onClick={() => setSection("Finance")} type="button">Open Finance ↗</button></div>
            <div className="dashboard-finance-metrics">{[["Income this month", "RM 4,300.00"], ["Expenses this month", "RM 1,250.00"], ["Net position", "RM 8,450.00"], ["Active accounts", "2"]].map(([label, value]) => <Card key={label}><span>{label}</span><strong>{value}</strong></Card>)}</div>
          </section>
          <div className="dashboard-content-grid"><section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">A GOOD PLACE TO START</p><h2>Today’s tasks</h2></div><button className="button button--ghost" onClick={() => setSection("Tasks")} type="button">View all</button></div>
            <Card className="dashboard-task-list" padding="compact">{samples.Tasks.rows.map((task) => <div className="dashboard-task-row" key={task}><button className="dashboard-task-check" aria-label={`Toggle ${task}`} aria-pressed={completed.includes(task)} onClick={() => setCompleted((items) => items.includes(task) ? items.filter((item) => item !== task) : [...items, task])} type="button">{completed.includes(task) ? "✓" : ""}</button><div><strong>{task}</strong><span>Sample task</span></div></div>)}</Card>
          </section><section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="text-eyebrow">MAKE SPACE FOR WHAT MATTERS</p><h2>Coming up</h2></div><button className="button button--ghost" onClick={() => setSection("Calendar")} type="button">Calendar</button></div>
            <div className="dashboard-appointment-list">{samples.Calendar.rows.slice(0, 2).map((item, index) => <Card className="dashboard-appointment" padding="compact" key={item}><div className="dashboard-appointment-date"><strong>{index + 1}</strong><span>Day</span></div><div><strong>{item.split(" · ")[0]}</strong><span>{item.split(" · ")[1]}</span></div></Card>)}</div>
          </section></div>
        </div> : <div className="section-page"><p className="text-eyebrow">{samples[section].eyebrow}</p><h1 className="heading-display">{section}</h1><p className="text-body">{samples[section].description}</p><div className="preview-cards">{samples[section].rows.map((row) => <Card key={row}><strong>{row}</strong><p className="text-body">Sample data</p></Card>)}</div></div>}
      </div>
      <footer className="app-footer">Visual preview · No personal records are loaded</footer>
    </section>
  </main>;
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><Preview /></React.StrictMode>);
