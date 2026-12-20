import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { billToday } from "../finance/billSchedule";
import { mergeInbox, notificationEvents, type InboxItem, type NotificationSources } from "./notificationModel";

type InboxContext = {
  items: InboxItem[]; unread: number; storageError: boolean; sourceError: boolean;
  markRead: (id: string, read: boolean) => void; markAllRead: () => void; clearHistory: () => void;
};
const Context = createContext<InboxContext | null>(null);

function parseHistory(raw: string | null): InboxItem[] {
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error("Invalid inbox");
  return value.filter((item): item is InboxItem => !!item && typeof item.id === "string" && typeof item.title === "string" &&
    typeof item.detail === "string" && typeof item.date === "string" && typeof item.createdAt === "string" &&
    ["tasks", "calendar", "finance"].includes(item.target) && (item.readAt === null || typeof item.readAt === "string"));
}
function loadHistory(key: string): InboxItem[] {
  try { return parseHistory(localStorage.getItem(key)); } catch { return []; }
}

export function NotificationProvider({ sources, sourceError = false, storageKey, children }: {
  sources: NotificationSources | null; sourceError?: boolean; storageKey: string; children: ReactNode;
}) {
  const [items, setItems] = useState<InboxItem[]>(() => loadHistory(storageKey));
  const [storageError, setStorageError] = useState(false);
  const [today, setToday] = useState(billToday);
  useEffect(() => {
    const timer = window.setInterval(() => setToday(billToday()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const events = useMemo(() => sources ? notificationEvents(sources, today) : [], [sources, today]);
  useEffect(() => {
    const now = new Date().toISOString();
    setItems((previous) => mergeInbox(previous, events, now));
  }, [events]);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(items)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [items, storageKey]);
  useEffect(() => {
    const receive = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      try { setItems(parseHistory(event.newValue)); } catch { setStorageError(true); }
    };
    window.addEventListener("storage", receive);
    return () => window.removeEventListener("storage", receive);
  }, [storageKey]);
  function markRead(id: string, read: boolean) {
    const now = new Date().toISOString();
    setItems((previous) => previous.map((item) => item.id === id ? { ...item, readAt: read ? now : null } : item));
  }
  function markAllRead() {
    const now = new Date().toISOString();
    setItems((previous) => previous.map((item) => item.readAt ? item : { ...item, readAt: now }));
  }
  function clearHistory() { setItems([]); }
  return <Context.Provider value={{ items, unread: items.filter((item) => !item.readAt).length, storageError, sourceError, markRead, markAllRead, clearHistory }}>{children}</Context.Provider>;
}

export function useNotifications() {
  const inbox = useContext(Context);
  if (!inbox) throw new Error("Notification provider is required.");
  return inbox;
}
