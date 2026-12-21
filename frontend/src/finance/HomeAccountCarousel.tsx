import { useRef, useState } from "react";
import { accountBalanceSen } from "./accountBalance";
import { financeMoney } from "./TransactionLedger";
import type { AccountType } from "./accountRepository";

export function HomeAccountCarousel({ accounts, transactions }: {
  accounts: { id: string; name: string; type: AccountType; openingBalanceSen: number; archived: boolean }[];
  transactions: Parameters<typeof accountBalanceSen>[3];
}) {
  const active = accounts.filter((account) => !account.archived);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const index = Math.max(0, active.findIndex((account) => account.id === selectedId));
  const account = active[index];

  function select(next: number) {
    if (!active.length) return;
    setSelectedId(active[(next + active.length) % active.length].id);
    setVisible(false);
  }

  if (!account) return <p className="account-privacy-note">No active accounts yet.</p>;
  return <div className="home-account-carousel" role="region" aria-label="Account cards" tabIndex={0}
    onKeyDown={(event) => {
      if (active.length > 1 && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
        event.preventDefault(); select(index + (event.key === "ArrowRight" ? 1 : -1));
      }
    }}
    onTouchStart={(event) => { const touch = event.touches[0]; touchStart.current = { x: touch.clientX, y: touch.clientY }; }}
    onTouchEnd={(event) => {
      if (!touchStart.current) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.current.x, dy = touch.clientY - touchStart.current.y;
      touchStart.current = null;
      if (active.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) select(index + (dx > 0 ? 1 : -1));
    }} onTouchCancel={() => { touchStart.current = null; }}>
    <div className="home-account-card" aria-live="polite">
      <span className="home-account-type">{account.type === "creditCard" ? "Credit card" : account.type === "bank" ? "Bank" : account.type === "cash" ? "Cash" : account.type === "investment" ? "Investment" : "Account"}</span>
      <h3>{account.name}</h3>
      <div className="home-account-amount">
        <strong>{visible ? financeMoney(accountBalanceSen(account.id, account.type, account.openingBalanceSen, transactions)) : "••••••"}</strong>
        <BalanceToggle visible={visible} onToggle={() => setVisible(!visible)} label="account balance" />
      </div>
      <small>{account.type === "creditCard" ? "Amount owed" : "Account balance"}</small>
    </div>
    {active.length > 1 && <div className="home-account-controls">
      <button type="button" aria-label="Previous account" onClick={() => select(index - 1)}>‹</button>
      <span>{index + 1} / {active.length}</span>
      <button type="button" aria-label="Next account" onClick={() => select(index + 1)}>›</button>
    </div>}
  </div>;
}

export function BalanceToggle({ visible, onToggle, label }: { visible: boolean; onToggle: () => void; label: string }) {
  return <button type="button" className="home-balance-toggle" aria-label={`${visible ? "Hide" : "Show"} ${label}`} aria-pressed={visible} onClick={onToggle}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
      {!visible && <path d="m3 3 18 18" />}
    </svg>
  </button>;
}
