import { useState } from "react";
import { CalendarBrowser } from "../calendar/CalendarBrowser";
import { calendarLabel } from "../calendar/calendarDates";
import { Button } from "../components/ui";
import { billToday, validBillDate } from "../finance/billSchedule";
import { getPreferences, formatScheduledTime } from "../settings/preferences";
import { LocalEditor, LocalEmpty, LocalHeading, LocalRow, RecordActions, removeRecord, replaceRecord, type Action, type Field, type Values } from "./LocalControls";
import { localId, type LocalAppointment, type LocalData } from "./localModel";
import { updateLocalData } from "./localStore";

const fields: Field[] = [
  { name: "title", label: "Appointment", required: true, maxLength: 160 },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "start", label: "Start", type: "time", required: true },
  { name: "end", label: "End", type: "time", required: true },
  { name: "location", label: "Location", maxLength: 200 },
  { name: "details", label: "Details", type: "textarea", maxLength: 2000 },
];

export function LocalCalendar({ data, act }: { data: LocalData; act: Action }) {
  const today = billToday();
  const [selected, setSelected] = useState(today);
  const [editing, setEditing] = useState<string | null>(null);
  const appointment = data.appointments.find((item) => item.id === editing);
  const items = data.appointments.filter((item) => item.date === selected).sort((a, b) => a.start.localeCompare(b.start));

  function save(values: Values) {
    if (!values.title.trim() || !validBillDate(values.date) || !values.start || !values.end || values.end <= values.start) {
      throw new Error("Enter a title, valid date and an end time after the start.");
    }
    const item: LocalAppointment = { id: appointment?.id ?? localId(), title: values.title.trim(), date: values.date, start: values.start, end: values.end, location: values.location.trim(), details: values.details.trim() };
    updateLocalData((draft) => replaceRecord(draft.appointments, item));
    setSelected(item.date);
    setEditing(null);
  }

  return <div className="calendar-page">
    <LocalHeading eyebrow="YOUR PERSONAL SPACE" title="Calendar" description="Browse dates and plan appointments." />
    <CalendarBrowser selected={selected} today={today} monday={getPreferences().weekStart === "monday"}
      onSelect={(day) => { setSelected(day); setEditing(null); }}
      eventsForDay={(day) => data.appointments.filter((item) => item.date === day).map((item) => item.title)} />
    <section className="calendar-agenda">
      <div className="calendar-agenda-heading"><div><p className="text-eyebrow">DAY PLAN</p><h2>{calendarLabel(selected, { weekday: "long", day: "numeric", month: "long" })}</h2></div>
        <Button onClick={() => setEditing("new")} variant="secondary">＋ Add to day</Button></div>
      {editing && <LocalEditor key={editing} title={appointment ? "Edit appointment" : "Add appointment"} fields={fields}
        initial={appointment ? { ...appointment } : { date: selected, start: "09:00", end: "10:00", location: "", details: "" }}
        onSave={save} onCancel={() => setEditing(null)} />}
      {items.length ? <div className="preview-cards">{items.map((item) => <LocalRow key={item.id} title={item.title}
        detail={`${formatScheduledTime(item.date, item.start)} – ${formatScheduledTime(item.date, item.end)}${item.location ? ` · ${item.location}` : ""}`}>
        <RecordActions onEdit={() => setEditing(item.id)} onDelete={() => act(() => updateLocalData((draft) => removeRecord(draft.appointments, item.id)))} />
      </LocalRow>)}</div> : <LocalEmpty>No appointments for this date yet.</LocalEmpty>}
    </section>
  </div>;
}
