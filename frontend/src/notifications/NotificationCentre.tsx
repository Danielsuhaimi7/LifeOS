import { formatDateKey } from "../settings/preferences";
import { useState } from "react";
import { Button, Card } from "../components/ui";
import { useNotifications } from "./NotificationProvider";
import type { NotificationTarget } from "./notificationModel";

export function NotificationBell({ onOpen }: { onOpen: () => void }) {
  const { unread } = useNotifications();
  return <button className="notification-bell" type="button" onClick={onOpen} aria-label={`Notifications, ${unread} unread`}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20a2 2 0 0 0 4 0" />
    </svg>{unread > 0 && <span>{unread > 99 ? "99+" : unread}</span>}
  </button>;
}

export function NotificationCentre({ onOpen }: { onOpen: (target: NotificationTarget) => void }) {
  const { items, unread, storageError, sourceError, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const visible = items.filter((item) => filter === "all" || (filter === "unread") === !item.readAt);
  return <section className="notification-centre" aria-label="Notification centre">
    <header className="finance-heading"><div><p className="text-eyebrow">YOUR INBOX</p><h1 className="heading-display">Notifications</h1><p className="text-body">Review updates from your LifeOS workspace.</p></div>
      <Button disabled={!unread} onClick={markAllRead} variant="secondary">Mark all as read</Button>
    </header>
    {storageError && <p role="alert" className="task-form-error">Notification history could not be saved in this browser.</p>}
    {sourceError && <p role="status" className="task-form-error">Some notification sources could not be loaded.</p>}
    <div className="finance-category-actions">{(["all", "unread", "read"] as const).map((value) =>
      <Button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)} variant={filter === value ? "secondary" : "ghost"}>{value[0].toUpperCase() + value.slice(1)}</Button>)}</div>
    {visible.length ? <div className="notification-list">{[...visible].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((item) => <Card key={item.id} className={`notification-item${item.readAt ? "" : " is-unread"}`}>
      <div><span className="text-eyebrow">{item.readAt ? "READ" : "UNREAD"}</span><h2>{item.title}</h2><p>{item.detail}</p><small>Due {formatDateKey(item.date)}</small></div>
      <div className="finance-category-actions"><Button onClick={() => { markRead(item.id, true); onOpen(item.target); }} variant="secondary">Open</Button>
        <Button onClick={() => markRead(item.id, !item.readAt)} variant="ghost">{item.readAt ? "Mark unread" : "Mark read"}</Button></div>
    </Card>)}</div> : <Card><p>{filter === "all" ? "No notifications yet." : `No ${filter} notifications.`}</p></Card>}
    <p className="account-privacy-note">History is saved in this browser. LifeOS checks due items while the app is open.</p>
  </section>;
}
