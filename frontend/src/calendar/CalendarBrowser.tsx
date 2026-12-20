import { useLayoutEffect, useRef, useState } from "react";
import { Button, Card } from "../components/ui";
import { calendarLabel, monthDays, shiftMonth } from "./calendarDates";

export function CalendarBrowser({ selected, today, monday, onSelect, eventsForDay }: {
  selected: string; today: string; monday: boolean; onSelect: (day: string) => void;
  eventsForDay: (day: string) => string[];
}) {
  const [range, setRange] = useState(() => ({ first: shiftMonth(selected.slice(0, 7), -3), last: shiftMonth(selected.slice(0, 7), 3) }));
  const viewport = useRef<HTMLDivElement>(null);
  const pending = useRef<{ month: string; offset: number } | null>({ month: selected.slice(0, 7), offset: 0 });
  const months: string[] = [];
  for (let month = range.first; month <= range.last; month = shiftMonth(month, 1)) months.push(month);

  useLayoutEffect(() => {
    const target = pending.current;
    const container = viewport.current;
    if (!target || !container) return;
    const element = container.querySelector<HTMLElement>(`[data-month="${target.month}"]`);
    if (element) {
      container.scrollTop += element.getBoundingClientRect().top - container.getBoundingClientRect().top - target.offset;
    }
    pending.current = null;
  }, [range]);

  function jump(day: string) {
    const month = day.slice(0, 7);
    pending.current = { month, offset: 0 };
    setRange({ first: shiftMonth(month, -3), last: shiftMonth(month, 3) });
    onSelect(day);
  }

  function scroll() {
    const container = viewport.current;
    if (!container || pending.current) return;
    if (container.scrollTop < 80) {
      const sections = Array.from(container.querySelectorAll<HTMLElement>("[data-month]"));
      const anchor = sections.find((item) => item.getBoundingClientRect().bottom > container.getBoundingClientRect().top);
      if (!anchor) return;
      pending.current = { month: anchor.dataset.month!, offset: anchor.getBoundingClientRect().top - container.getBoundingClientRect().top };
      setRange((value) => ({ ...value, first: shiftMonth(value.first, -3) }));
    } else if (container.scrollHeight - container.scrollTop - container.clientHeight < 120) {
      setRange((value) => ({ ...value, last: shiftMonth(value.last, 3) }));
    }
  }

  const weekdays = monday ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const selectedMonth = selected.slice(0, 7);
  function move(amount: number) {
    const month = shiftMonth(selectedMonth, amount);
    const last = new Date(month + "-01T00:00:00Z");
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    jump(month + "-" + String(Math.min(Number(selected.slice(8)), last.getUTCDate())).padStart(2, "0"));
  }

  return <Card className="calendar-shell">
    <div className="calendar-toolbar"><div><h2>Browse calendar</h2><p className="text-muted">Scroll through months and select a date</p></div>
      <div className="calendar-nav"><Button aria-label="Previous month" onClick={() => move(-1)} variant="ghost">‹</Button><Button onClick={() => jump(today)} variant="ghost">Today</Button><Button aria-label="Next month" onClick={() => move(1)} variant="ghost">›</Button></div>
    </div>
    <div className="calendar-scroll" ref={viewport} onScroll={scroll} tabIndex={0} aria-label="Scrollable calendar">
      {months.map((month) => <section className="calendar-month" data-month={month} key={month}>
        <h3>{calendarLabel(month + "-01", { month: "long", year: "numeric" })}</h3>
        <div className="calendar-month-grid">
          {weekdays.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
          {monthDays(month, monday).map((day) => {
            const events = eventsForDay(day);
            if (!day.startsWith(month)) return <span key={day} aria-hidden="true" />;
            return <button key={day} type="button" className={`calendar-date${day === selected ? " is-selected" : ""}${day === today ? " is-today" : ""}`}
              aria-pressed={day === selected} aria-label={calendarLabel(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + (events.length ? `, ${events.length} appointments` : "")}
              onClick={() => onSelect(day)}>
              <span>{Number(day.slice(8))}</span>{events.length > 0 && <small aria-hidden="true">{events.length} event{events.length === 1 ? "" : "s"}</small>}
            </button>;
          })}
        </div>
      </section>)}
    </div>
  </Card>;
}
