import { useEffect, useRef, useState } from "react";
import { NoteActions } from "./NoteActions";

export function ChecklistItemRow({ text, checked, onChange, onDelete }: {
  text: string; checked: boolean; onChange: (change: { text?: string; checked?: boolean }) => void; onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editing) input.current?.focus(); }, [editing]);
  return <div className="checklist-item-row">
    <input type="checkbox" aria-label={`Mark ${text || "item"} complete`} checked={checked} onChange={(event) => onChange({ checked: event.target.checked })} />
    <input ref={input} aria-label="Checklist item text" className={checked ? "is-checked" : ""} value={text} maxLength={1000}
      readOnly={!editing} onChange={(event) => onChange({ text: event.target.value })} onBlur={() => setEditing(false)}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === "Escape") { event.preventDefault(); setEditing(false); } }} />
    <NoteActions title={text || "Checklist item"} item onEdit={() => setEditing(true)} onDelete={onDelete} />
  </div>;
}
