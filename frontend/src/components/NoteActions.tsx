import { Button } from "./ui";

export function NoteActions({ title, onEdit, onDelete, item = false }: { title: string; onEdit?: () => void; onDelete: () => void; item?: boolean }) {
  return <div className="note-icon-actions">
    {onEdit && <Button variant="ghost" className="note-icon-button" aria-label={`Edit ${title}`} title={item ? "Edit item" : "Edit note"} onClick={onEdit}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5 4 4M4 20l4-1 12-12a2.1 2.1 0 0 0-3-3L5 16z" /></svg>
    </Button>}
    <Button variant="ghost" className="note-icon-button note-delete-icon" aria-label={`Delete ${title}`} title={item ? "Delete item" : "Delete note"}
      onClick={() => { if (window.confirm(item ? "Delete this checklist item?" : "Delete this note?")) onDelete(); }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg>
    </Button>
  </div>;
}
