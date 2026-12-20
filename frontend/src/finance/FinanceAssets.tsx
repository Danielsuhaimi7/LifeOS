import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { Button, Card } from "../components/ui";
import { billToday } from "./billSchedule";
import { assetTypeLabels, assetTypes, parseAssetValue, validateAsset, type AssetInput, type AssetType } from "./assetModel";
import { saveAsset, setAssetArchived, subscribeToAssets, type LifeAsset } from "./assetRepository";

function currency(sen: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(sen / 100);
}

function AssetEditor({ asset, saving, onSave, onCancel }: {
  asset: LifeAsset | null; saving: boolean; onSave: (input: AssetInput) => Promise<void>; onCancel: () => void;
}) {
  const [name, setName] = useState(asset?.name ?? "");
  const [type, setType] = useState<AssetType>(asset?.type ?? "property");
  const [value, setValue] = useState(asset ? (asset.valueSen / 100).toFixed(2) : "");
  const [date, setDate] = useState(asset?.valuedOn ?? billToday());
  const [note, setNote] = useState(asset?.note ?? "");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valueSen = parseAssetValue(value);
    if (valueSen === null) return setError("Enter a valid MYR value with up to two decimal places.");
    const input = { name: name.trim(), type, valueSen, valuedOn: date, note: note.trim() || null, archived: asset?.archived ?? false };
    const validation = validateAsset(input);
    if (validation) return setError(validation);
    setError("");
    await onSave(input);
  }
  return <Card className="finance-bill-editor"><h3>{asset ? "Edit asset" : "Add asset"}</h3>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Asset name</span><input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Car" /></label>
      <label className="task-field"><span>Type</span><select value={type} onChange={(event) => setType(event.target.value as AssetType)}>{assetTypes.map((item) => <option key={item} value={item}>{assetTypeLabels[item]}</option>)}</select></label>
      <label className="task-field"><span>Estimated value (MYR)</span><input required inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} /></label>
      <label className="task-field"><span>Valuation date</span><input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="task-field"><span>Note (optional)</span><input maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving} type="submit" variant="secondary">Save asset</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

export function FinanceAssets({ onError }: { onError: (error: unknown) => void }) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<LifeAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archived, setArchived] = useState(false);
  const [editor, setEditor] = useState<{ asset: LifeAsset | null } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    if (!user) { setAssets([]); setLoading(false); return; }
    setLoading(true);
    return subscribeToAssets(user.uid, (items) => { setAssets(items); setLoading(false); }, (error) => { onError(error); setLoading(false); });
  }, [user, onError]);
  async function run(action: () => Promise<void>, done: () => void) {
    setSaving(true);
    try { await action(); done(); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }
  async function save(input: AssetInput) {
    if (user) await run(() => saveAsset(user.uid, input, editor?.asset?.id), () => setEditor(null));
  }
  const visible = assets.filter((item) => item.archived === archived).sort((a, b) => a.name.localeCompare(b.name));
  return <section className="finance-planning" aria-label="Manually valued assets">
    <div className="finance-section-heading"><div><p className="text-eyebrow">YOUR ASSETS</p><h2>Manually valued assets</h2></div><Button onClick={() => setEditor({ asset: null })} variant="secondary">＋ Add asset</Button></div>
    <p className="account-privacy-note">Track property, vehicles and other assets using your own estimates. Avoid adding balances already tracked in Accounts.</p>
    {editor && <AssetEditor key={editor.asset?.id ?? "new"} asset={editor.asset} saving={saving} onSave={save} onCancel={() => setEditor(null)} />}
    <div className="finance-category-actions"><Button onClick={() => setArchived(false)} variant={archived ? "ghost" : "secondary"}>Active</Button><Button onClick={() => setArchived(true)} variant={archived ? "secondary" : "ghost"}>Archived</Button></div>
    {loading ? <p>Loading assets…</p> : !visible.length ? <Card className="finance-empty finance-empty--compact"><p>{archived ? "No archived assets." : "No manually valued assets yet."}</p></Card> : <div className="finance-budget-list">{visible.map((asset) => <Card className="finance-budget-row" key={asset.id}>
      <div className="finance-budget-row-heading"><div><strong>{asset.name}</strong><span>{assetTypeLabels[asset.type]} · {currency(asset.valueSen)}</span><span>Valued {asset.valuedOn.split("-").reverse().join("/")}</span>{asset.note && <span>{asset.note}</span>}</div>
        <div className="finance-category-actions"><Button onClick={() => setEditor({ asset })} variant="ghost">Edit</Button>
          {pending === asset.id ? <><Button disabled={saving} onClick={() => { if (user) void run(() => setAssetArchived(user.uid, asset.id, !asset.archived), () => setPending(null)); }} variant="ghost">Confirm</Button><Button onClick={() => setPending(null)} variant="ghost">Cancel</Button></> : <Button onClick={() => setPending(asset.id)} variant="ghost">{asset.archived ? "Restore" : "Archive"}</Button>}
        </div>
      </div>
    </Card>)}</div>}
  </section>;
}
