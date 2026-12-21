import { formatDateKey, formatMoney } from "../settings/preferences";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button, Card } from "../components/ui";
import { parseSavingsAmount } from "../finance/savingsModel";

export type Field = {
  name: string; label: string; type?: "text" | "date" | "time" | "number" | "textarea" | "select";
  required?: boolean; options?: { value: string; label: string }[]; maxLength?: number; placeholder?: string; suggestions?: string[];
};
export type Values = Record<string, string>;
export type Action = (operation: () => void) => void;

export function LocalEditor({ title, fields, initial = {}, onSave, onCancel }: {
  title: string; fields: Field[]; initial?: Values; onSave: (values: Values) => void; onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const id = useId();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Values = {};
    new FormData(event.currentTarget).forEach((value, key) => { values[key] = String(value); });
    try { onSave(values); }
    catch (value) { setError(value instanceof Error ? value.message : "Could not save this record."); }
  }
  return <Card className="finance-bill-editor">
    <h3>{title}</h3>
    <form className="finance-bill-form" onSubmit={submit}>
      {fields.map((field) => <label className="task-field" key={field.name}><span>{field.label}</span>
        {field.type === "select" ? <select name={field.name} required={field.required} defaultValue={initial[field.name] ?? field.options?.[0]?.value ?? ""}>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
          : field.type === "textarea" ? <textarea name={field.name} required={field.required} maxLength={field.maxLength} defaultValue={initial[field.name] ?? ""} rows={4} />
          : <><input name={field.name} type={field.type ?? "text"} required={field.required} maxLength={field.maxLength} placeholder={field.placeholder} defaultValue={initial[field.name] ?? ""} list={field.suggestions ? id + field.name : undefined} step={field.type === "number" ? "0.01" : undefined} />
            {field.suggestions && <datalist id={id + field.name}>{field.suggestions.map((name) => <option key={name} value={name} />)}</datalist>}</>}
      </label>)}
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button type="submit" variant="primary">Save</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

export function LocalHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="dashboard-heading"><div><p className="text-eyebrow">{eyebrow}</p><h1 className="heading-display">{title}</h1><p className="text-body">{description}</p></div>{action}</header>;
}

export function LocalRow({ title, detail, children, className = "" }: { title: string; detail?: string; children?: ReactNode; className?: string }) {
  return <Card className={"finance-budget-row local-record-card " + className}><div className="finance-budget-row-heading"><div><strong>{title}</strong>{detail && <span>{detail}</span>}</div><div className="finance-category-actions">{children}</div></div></Card>;
}

export function LocalEmpty({ children }: { children: ReactNode }) {
  return <Card className="dashboard-empty"><span aria-hidden="true">✦</span><p>{children}</p></Card>;
}

export function money(sen: number) {
  return formatMoney(sen);
}
export function amount(value: string) {
  const sen = parseSavingsAmount(value);
  if (sen === null) throw new Error("Enter a positive MYR amount with up to two decimal places.");
  return sen;
}
export function dateLabel(value: string) { return value ? formatDateKey(value) : "No date"; }
export function options(values: string[]) { return values.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })); }
export function removeRecord<T extends { id: string }>(items: T[], id: string) {
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) items.splice(index, 1);
}
export function replaceRecord<T extends { id: string }>(items: T[], item: T) {
  const index = items.findIndex((entry) => entry.id === item.id);
  if (index < 0) items.push(item); else items[index] = item;
}
export function RecordActions({ onEdit, onDelete }: { onEdit: () => void; onDelete?: () => void }) {
  return <><Button onClick={onEdit} variant="ghost">Edit</Button>{onDelete && <Button onClick={() => { if (window.confirm("Delete this local record?")) onDelete(); }} variant="ghost">Delete</Button>}</>;
}
