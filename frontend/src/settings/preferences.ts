import { homeWidgets, parseHiddenHomeWidgets, parseHomeWidgetOrder, type HomeWidget } from "./homeWidgetOrder.ts";
export const timeZones = ["Asia/Kuala_Lumpur", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "America/New_York", "UTC"] as const;
export type Preferences = {
  theme: "light" | "dark" | "system";
  dateFormat: "DMY" | "MDY" | "ISO";
  currencyDisplay: "symbol" | "code";
  displayTimeZone: typeof timeZones[number];
  weekStart: "sunday" | "monday";
  homeWidgetOrder: HomeWidget[];
  homeHiddenWidgets: HomeWidget[];
};
export const defaultPreferences: Preferences = {
  theme: "light", dateFormat: "DMY", currencyDisplay: "symbol",
  displayTimeZone: "Asia/Kuala_Lumpur", weekStart: "sunday", homeWidgetOrder: [...homeWidgets], homeHiddenWidgets: [],
};
export function parsePreferences(value: unknown): Preferences {
  if (!value || typeof value !== "object") return { ...defaultPreferences };
  const input = value as Record<string, unknown>;
  return {
    theme: input.theme === "dark" || input.theme === "system" ? input.theme : "light",
    dateFormat: input.dateFormat === "MDY" || input.dateFormat === "ISO" ? input.dateFormat : "DMY",
    currencyDisplay: input.currencyDisplay === "code" ? "code" : "symbol",
    displayTimeZone: timeZones.find((zone) => zone === input.displayTimeZone) ?? defaultPreferences.displayTimeZone,
    weekStart: input.weekStart === "monday" ? "monday" : "sunday",
    homeWidgetOrder: parseHomeWidgetOrder(input.homeWidgetOrder),
    homeHiddenWidgets: parseHiddenHomeWidgets(input.homeHiddenWidgets),
  };
}
export function formatDateKey(value: string, preferences: Preferences = getPreferences()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [year, month, day] = value.split("-");
  return preferences.dateFormat === "ISO" ? value : preferences.dateFormat === "MDY" ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
}
export function formatMoney(sen: number, preferences: Preferences = getPreferences()) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", currencyDisplay: preferences.currencyDisplay, minimumFractionDigits: 2 }).format(sen / 100);
}
export function formatDisplayTime(date: Date, preferences: Preferences = getPreferences()) {
  const time = new Intl.DateTimeFormat("en-MY", { timeZone: preferences.displayTimeZone, hour: "numeric", minute: "2-digit" }).format(date);
  function dayInZone(timeZone: string) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
  }
  const day = dayInZone(preferences.displayTimeZone);
  return day === dayInZone("Asia/Kuala_Lumpur") ? time : `${formatDateKey(day, preferences)} · ${time}`;
}
export function formatScheduledTime(day: string, time: string) {
  const date = new Date(`${day}T${time}:00+08:00`);
  return Number.isNaN(date.getTime()) ? time : formatDisplayTime(date);
}
const storageKey = "lifeos-display-preferences-v1";
let current = { ...defaultPreferences };
try {
  if (typeof window !== "undefined") current = parsePreferences(JSON.parse(window.localStorage.getItem(storageKey) || "null"));
} catch { /* Keep defaults if browser storage is unavailable */ }
const listeners = new Set<() => void>();
export function getPreferences() { return current; }
export function subscribePreferences(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function savePreferences(value: Preferences) {
  const next = parsePreferences(value);
  localStorage.setItem(storageKey, JSON.stringify(next));
  current = next;
  listeners.forEach((listener) => listener());
}
if (typeof window !== "undefined") window.addEventListener("storage", (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  try { current = parsePreferences(JSON.parse(event.newValue || "null")); }
  catch { current = { ...defaultPreferences }; }
  listeners.forEach((listener) => listener());
});
