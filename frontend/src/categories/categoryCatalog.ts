import { useEffect, useState } from "react";

export type CatalogKind = "task" | "income" | "expense";
export type CatalogEntry = { kind: CatalogKind; name: string; archived: boolean };
export const categoryKey = (name: string) => name.trim().toLocaleLowerCase();
export const sameCategory = (a: Pick<CatalogEntry, "kind" | "name">, b: Pick<CatalogEntry, "kind" | "name">) =>
  a.kind === b.kind && categoryKey(a.name) === categoryKey(b.name);

export function mergeCatalog(saved: CatalogEntry[], discovered: Pick<CatalogEntry, "kind" | "name">[]): CatalogEntry[] {
  const entries: CatalogEntry[] = [];
  for (const item of [...saved, ...discovered.map((entry) => ({ ...entry, archived: false }))]) {
    const name = item.name.trim();
    if (name && !entries.some((entry) => sameCategory(entry, item))) entries.push({ ...item, name });
  }
  return entries.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
}
export function validateCategory(name: string, kind: CatalogKind, entries: CatalogEntry[], original?: string) {
  if (!name.trim() || name.trim().length > 60) return "Enter a category name of up to 60 characters.";
  if (entries.some((item) => item.kind === kind && categoryKey(item.name) === categoryKey(name) && categoryKey(item.name) !== categoryKey(original ?? "")))
    return "A category with that name already exists for this type.";
  if (kind === "task" && categoryKey(original ?? "") === "expiry" && categoryKey(name) !== "expiry")
    return "Expiry is used for expiry reminders and cannot be renamed.";
  return "";
}
const storageKey = (scope: string) => `lifeos-category-catalog-v1:${scope}`;
export function readCatalog(scope: string): CatalogEntry[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey(scope)) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is CatalogEntry => !!item &&
      ["task", "income", "expense"].includes(item.kind) && typeof item.name === "string" && typeof item.archived === "boolean") : [];
  } catch { return []; }
}
export function writeCatalog(scope: string, entries: CatalogEntry[]) {
  window.localStorage.setItem(storageKey(scope), JSON.stringify(entries));
  window.dispatchEvent(new CustomEvent("lifeos-catalog-change", { detail: scope }));
}
export function useCatalog(scope: string) {
  const [entries, setEntries] = useState(() => readCatalog(scope));
  useEffect(() => {
    const refresh = () => setEntries(readCatalog(scope));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("lifeos-catalog-change", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("lifeos-catalog-change", refresh); };
  }, [scope]);
  return entries;
}
export function categorySuggestions(entries: CatalogEntry[], kind: CatalogKind) {
  return entries.filter((entry) => entry.kind === kind && !entry.archived).map((entry) => entry.name);
}
export function archivedCategory(entries: CatalogEntry[], kind: CatalogKind, name: string) {
  return entries.some((entry) => entry.kind === kind && entry.archived && categoryKey(entry.name) === categoryKey(name));
}
