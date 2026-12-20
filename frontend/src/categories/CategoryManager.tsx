import { useState, type FormEvent } from "react";
import { Button, Card } from "../components/ui";
import { categoryKey, mergeCatalog, sameCategory, useCatalog, validateCategory, writeCatalog, type CatalogEntry, type CatalogKind } from "./categoryCatalog";

export function CategoryManager({ scope, discovered, kinds, onRename, note }: {
  scope: string; discovered: Pick<CatalogEntry, "kind" | "name">[]; kinds: CatalogKind[];
  onRename: (kind: CatalogKind, oldName: string, newName: string) => void | Promise<void>; note?: string;
}) {
  const saved = useCatalog(scope);
  const entries = mergeCatalog(saved, discovered).filter((item) => kinds.includes(item.kind));
  const [kind, setKind] = useState<CatalogKind>(kinds[0]);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<CatalogEntry | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function save(next: CatalogEntry[]) {
    const untouched = saved.filter((item) => !kinds.includes(item.kind));
    writeCatalog(scope, [...untouched, ...next]);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedKind = editing?.kind ?? kind;
    const issue = validateCategory(name, selectedKind, entries, editing?.name);
    if (issue) { setError(issue); return; }
    setBusy(true); setError("");
    try {
      if (editing) {
        if (editing.name !== name.trim()) await onRename(selectedKind, editing.name, name.trim());
        save(entries.map((item) => sameCategory(item, editing) ? { ...item, name: name.trim() } : item));
      } else {
        save([...entries, { kind: selectedKind, name: name.trim(), archived: false }]);
      }
      setName(""); setEditing(null);
    } catch (value) { setError(value instanceof Error ? value.message : "Could not save the category."); }
    finally { setBusy(false); }
  }
  function archive(entry: CatalogEntry) {
    try {
      save(entries.map((item) => sameCategory(item, entry) ? { ...item, archived: !item.archived } : item));
      setError("");
    } catch { setError("Could not save categories in this browser."); }
  }
  return <section className="settings-section" aria-labelledby="category-settings-heading">
    <div className="settings-section-heading"><div><p className="text-eyebrow">ORGANIZATION</p><h2 id="category-settings-heading">Categories</h2></div></div>
    <Card className="finance-planning-card">
      {note && <p className="settings-note">{note}</p>}
      <form className="finance-category-form" onSubmit={(event) => void submit(event)}>
        <label className="task-field"><span>Name</span><input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} /></label>
        {!editing && kinds.length > 1 && <label className="task-field"><span>Type</span><select value={kind} onChange={(event) => setKind(event.target.value as CatalogKind)}>{kinds.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>}
        <Button disabled={busy} type="submit" variant="secondary">{editing ? "Save name" : "Add category"}</Button>
        {editing && <Button onClick={() => { setEditing(null); setName(""); setError(""); }} variant="ghost">Cancel</Button>}
      </form>
      {error && <p role="alert" className="task-form-error">{error}</p>}
      {entries.length === 0 ? <p className="settings-note">No categories yet.</p> : <div className="finance-category-list">{entries.map((entry) =>
        <div className="finance-category-row" key={entry.kind + ":" + categoryKey(entry.name)}>
          <div className="finance-category-info"><span>{entry.kind}{entry.archived ? " · Archived" : ""}</span><strong>{entry.name}</strong></div>
          <div className="finance-category-actions"><Button disabled={busy} onClick={() => { setEditing(entry); setName(entry.name); setError(""); }} variant="ghost">Rename</Button>
            <Button disabled={busy} onClick={() => archive(entry)} variant="ghost">{entry.archived ? "Restore" : "Archive"}</Button></div>
        </div>)}</div>}
    </Card>
  </section>;
}
