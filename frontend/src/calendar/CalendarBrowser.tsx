import { Button, Card } from "../components/ui";
import { calendarLabel, monthDays, shiftMonth } from "./calendarDates";

export function CalendarBrowser({ selected, today, monday, onSelect, eventsForDay }: {
  selected: string; today: string; monday: boolean; onSelect: (day: string) => void;
  eventsForDay: (day: string) => string[];
}) {
  const month = selected.slice(0, 7);
  const days = monthDays(month, monday);
  const lastIndex = days.reduce((last, day, index) => day.startsWith(month) ? index : last, 0);
  const visibleDays = days.slice(0, Math.ceil((lastIndex + 1) / 7) * 7);
  const weekdays = monday ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function move(amount: number) {
    const next = shiftMonth(month, amount);
    const last = new Date(next + "-01T00:00:00Z");
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    onSelect(next + "-" + String(Math.min(Number(selected.slice(8)), last.getUTCDate())).padStart(2, "0"));
  }

  return <Card className="calendar-shell">
    <div className="calendar-toolbar">
      <div><h2>{calendarLabel(month + "-01", { month: "long", year: "numeric" })}</h2><p className="text-muted">Select a date to see or add appointments</p></div>
      <div className="calendar-nav"><Button aria-label="Previous month" onClick={() => move(-1)} variant="ghost">‹</Button><Button onClick={() => onSelect(today)} variant="ghost">Today</Button><Button aria-label="Next month" onClick={() => move(1)} variant="ghost">›</Button></div>
    </div>
    <div className="calendar-month-grid">
      {weekdays.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
      {visibleDays.map((day) => {
        if (!day.startsWith(month)) return <span key={day} aria-hidden="true" />;
        const events = eventsForDay(day);
        return <button key={day} type="button" className={`calendar-date${day === selected ? " is-selected" : ""}${day === today ? " is-today" : ""}`}
          aria-pressed={day === selected} aria-label={calendarLabel(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + (events.length ? `, ${events.length} appointments` : "")}
          onClick={() => onSelect(day)}>
          <span>{Number(day.slice(8))}</span>{events.length > 0 && <span className="calendar-event-dots" aria-hidden="true">{events.slice(0, 3).map((_, index) => <i key={index} className={`calendar-event-dot calendar-event-dot--${index}`} />)}</span>}
        </button>;
      })}
    </div>
  </Card>;
}
