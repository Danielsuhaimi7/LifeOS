import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Card } from "./ui";

export const quickAddItems = ["expense", "income", "transfer", "task", "appointment", "note"] as const;
export type QuickAddKind = typeof quickAddItems[number];
export function quickAddLabel(kind: QuickAddKind) { return kind[0].toUpperCase() + kind.slice(1); }

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  return <dialog ref={ref} className="quick-add-dialog" aria-label="Quick add" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    {children}
  </dialog>;
}

export function QuickAddDialog({ render }: { render: (kind: QuickAddKind, close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<QuickAddKind | null>(null);
  function close() { setOpen(false); setKind(null); }
  return <>
    <button className="quick-add-trigger" type="button" aria-label="Add new item" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <span aria-hidden="true">＋</span><span className="quick-add-trigger-label">Add</span>
    </button>
    {open && <Modal onClose={close}>
      {kind ? <><div className="quick-add-dialog-nav"><Button onClick={() => setKind(null)} variant="ghost">← Add menu</Button><Button onClick={close} variant="ghost">Close</Button></div>{render(kind, close)}</> :
        <div className="quick-add-menu"><div className="quick-add-dialog-nav"><div><p className="text-eyebrow">LIFEOS</p><h2>Add new</h2></div><Button onClick={close} variant="ghost">Close</Button></div>
          <div className="quick-add-options">{quickAddItems.map((item) => <Button key={item} onClick={() => setKind(item)} variant="secondary">{quickAddLabel(item)}</Button>)}</div>
        </div>}
    </Modal>}
  </>;
}

export function QuickNoteEditor({ onSave, onCancel, saving }: { onSave: (title: string, body: string) => Promise<void>; onCancel: () => void; saving: boolean }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim()) await onSave(title.trim(), body);
  }
  return <Card className="task-editor"><form onSubmit={(event) => void submit(event)}>
    <h2>New note</h2>
    <label className="task-field"><span>Title</span><input autoFocus required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
    <label className="task-field"><span>Content</span><textarea maxLength={20000} rows={5} value={body} onChange={(event) => setBody(event.target.value)} /></label>
    <div className="task-form-actions"><Button onClick={onCancel} variant="ghost">Cancel</Button><Button disabled={saving} type="submit" variant="primary">Save note</Button></div>
  </form></Card>;
}
