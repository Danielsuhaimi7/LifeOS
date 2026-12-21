import { useState } from "react";
import { Button, Card } from "../components/ui";
import { readCatalog, sameCategory, writeCatalog } from "../categories/categoryCatalog";
import { getPreferences, savePreferences } from "../settings/preferences";
import { connectedCollections, localCollections, parseBackup, type Backup, type ConnectedData } from "./backupModel";
import type { LocalData } from "../local/localModel";

function download(backup: Backup) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `lifeos-${backup.workspace}-${backup.exportedAt.slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function BackupPanel({ workspace, scope, getData, restore }: {
  workspace: Backup["workspace"]; scope: string;
  getData: () => LocalData | ConnectedData | Promise<LocalData | ConnectedData>;
  restore: (backup: Backup, replace: boolean) => void | Promise<void>;
}) {
  const [pending, setPending] = useState<Backup | null>(null);
  const [replace, setReplace] = useState(false);
  const [includeSettings, setIncludeSettings] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function exportFile() {
    setBusy(true); setMessage("");
    try {
      const data = await getData();
      download({ format: "lifeos-backup", version: 1, workspace, exportedAt: new Date().toISOString(),
        data, preferences: getPreferences(), catalog: readCatalog(scope) });
      setMessage("Backup downloaded. Keep the file somewhere private.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not export the backup."); }
    finally { setBusy(false); }
  }
  async function readFile(file?: File) {
    if (!file) return;
    setPending(null); setMessage(""); setConfirmed(false); setReplace(false); setIncludeSettings(false);
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Choose a backup smaller than 20 MB.");
      setPending(parseBackup(JSON.parse(await file.text()), workspace));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not read the backup."); }
  }
  async function apply() {
    if (!pending || (replace && !confirmed)) return;
    setBusy(true); setMessage("");
    try {
      await restore(pending, replace);
      setPending(null);
      if (includeSettings) {
        try {
          if (pending.preferences) savePreferences(pending.preferences);
          if (pending.catalog) {
            const incoming = workspace === "connected" ? pending.catalog.filter((entry) => entry.kind === "task") : pending.catalog;
            const existing = replace ? [] : readCatalog(scope);
            writeCatalog(scope, [...existing, ...incoming.filter((entry) => !existing.some((item) => sameCategory(item, entry)))]);
          }
        } catch { setMessage("Records restored, but browser preferences or categories could not be saved."); return; }
      }
      setMessage("Restore completed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Restore failed."); }
    finally { setBusy(false); }
  }
  const counts = pending ? (workspace === "local" ? localCollections : connectedCollections)
    .map((key) => [key, (pending.data as unknown as Record<string, unknown[]>)[key]?.length ?? 0] as const).filter(([, count]) => count) : [];
  return <section className="settings-section" aria-labelledby="backup-heading">
    <div className="settings-section-heading"><div><p className="text-eyebrow">YOUR DATA</p><h2 id="backup-heading">Backup and restore</h2></div></div>
    <Card className="finance-planning-card">
      <p>Download a JSON copy of your {workspace} records and browser preferences. Backups contain personal data. Notification history is excluded.</p>
      {workspace === "connected" && <p className="settings-note">Connected restore merges new records only, up to 400 at a time. Restored creation and update timestamps use the restore time.</p>}
      <div className="finance-category-actions">
        <Button disabled={busy} onClick={() => void exportFile()} variant="secondary">Download backup</Button>
        <label className="local-file-button button button--secondary">Choose backup<input type="file" disabled={busy} accept=".json,application/json" onChange={(event) => { void readFile(event.target.files?.[0]); event.target.value = ""; }} /></label>
      </div>
      {pending && <div className="backup-preview">
        <h3>Review backup</h3><p>{counts.length ? counts.map(([name, count]) => `${name}: ${count}`).join(" · ") : "No records"}</p>
        <label className="task-field"><span>Restore method</span><select value={replace ? "replace" : "merge"} onChange={(event) => { setReplace(event.target.value === "replace"); setConfirmed(false); }}>
          <option value="merge">Merge with existing records</option>{workspace === "local" && <option value="replace">Replace local records</option>}
        </select></label>
        <label className="calendar-all-day"><input type="checkbox" checked={includeSettings} onChange={(event) => setIncludeSettings(event.target.checked)} /> Restore browser preferences and category list</label>
        {replace && <label className="calendar-all-day"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> I understand this replaces all local records</label>}
        <div className="finance-category-actions"><Button disabled={busy || (replace && !confirmed)} onClick={() => void apply()} variant="primary">Restore records</Button>
          <Button disabled={busy} onClick={() => setPending(null)} variant="ghost">Cancel</Button></div>
      </div>}
      {message && <p role="status" className="settings-note">{message}</p>}
    </Card>
  </section>;
}
