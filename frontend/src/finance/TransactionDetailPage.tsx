import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../components/ui";

export function TransactionDetailPage({ onBack, onDelete, children, saving = false }: {
  onBack: () => void; onDelete?: () => void | Promise<void>; children: ReactNode; saving?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  async function remove() {
    if (!onDelete) return;
    try { await onDelete(); }
    catch (value) { setError(value instanceof Error ? value.message : "Could not delete this transaction."); }
  }

  return <div className="transaction-detail-page">
    <Button onClick={onBack} variant="ghost">← Back to transactions</Button>
    <h1 className="heading-display" ref={heading} tabIndex={-1}>Transaction details</h1>
    {children}
    {onDelete && <section className="transaction-delete-section">
      {confirm ? <>
        <p role="alert">Delete this transaction? Account balances will change.</p>
        <div className="finance-category-actions">
          <Button disabled={saving} onClick={() => void remove()} variant="secondary">Confirm delete</Button>
          <Button onClick={() => setConfirm(false)} variant="ghost">Keep transaction</Button>
        </div>
      </> : <Button className="transaction-delete-button" onClick={() => setConfirm(true)} variant="ghost">Delete transaction</Button>}
      {error && <p role="alert">{error}</p>}
    </section>}
  </div>;
}
