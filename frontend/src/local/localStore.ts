import { useSyncExternalStore } from "react";
import { emptyLocalData, type LocalData } from "./localModel.ts";

const key = "lifeos-local-workspace-v1";
const collections = ["tasks", "appointments", "notes", "accounts", "transactions", "bills", "billPayments", "loans", "repayments", "goals", "contributions", "assets"] as const;

export function migrateLocalData(value: unknown): unknown {
  if (value && typeof value === "object" && (value as Record<string, unknown>).version === 1 && !("assets" in value)) {
    return { ...value, assets: [] };
  }
  return value;
}

export function isLocalData(value: unknown): value is LocalData {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return data.version === 1 && collections.every((name) => Array.isArray(data[name]) &&
    (data[name] as unknown[]).every((item) => !!item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string"));
}

let current = emptyLocalData();
let loadError = "";
try {
  const stored = localStorage.getItem(key);
  if (stored) {
    const parsed = migrateLocalData(JSON.parse(stored));
    if (!isLocalData(parsed)) throw new Error("Unrecognized local data");
    current = parsed;
  }
} catch {
  loadError = "Local data could not be loaded. Export or reset the stored workspace in Settings before making changes.";
}
const listeners = new Set<() => void>();
function notify() { listeners.forEach((listener) => listener()); }
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
function snapshot() { return current; }

window.addEventListener("storage", (event) => {
  if (event.key !== key) return;
  try {
    const parsed = migrateLocalData(event.newValue ? JSON.parse(event.newValue) : emptyLocalData());
    if (!isLocalData(parsed)) throw new Error("Invalid workspace");
    current = parsed; loadError = ""; notify();
  } catch { loadError = "Another tab saved unreadable local data. Reset or import a workspace in Settings."; notify(); }
});

export function useLocalData() { return useSyncExternalStore(subscribe, snapshot); }
export function localLoadError() { return loadError; }

export function updateLocalData(change: (draft: LocalData) => void) {
  if (loadError) throw new Error(loadError);
  const draft = structuredClone(current);
  change(draft);
  localStorage.setItem(key, JSON.stringify(draft));
  current = draft;
  notify();
}

export function replaceLocalData(data: LocalData) {
  if (!isLocalData(data)) throw new Error("This file is not a recognized LifeOS local workspace.");
  localStorage.setItem(key, JSON.stringify(data));
  current = structuredClone(data); loadError = ""; notify();
}

export function rawLocalData() { return localStorage.getItem(key) ?? JSON.stringify(current); }
