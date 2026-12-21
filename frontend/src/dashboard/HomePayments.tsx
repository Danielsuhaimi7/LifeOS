import { useEffect, useState } from "react";
import { Card } from "../components/ui";
import { subscribeToBills, type LifeBill } from "../finance/billRepository";
import { subscribeToBillPayments, type BillPayment } from "../finance/billPaymentRepository";
import { subscribeToLoans, type LifeLoan } from "../finance/loanRepository";
import { billToday } from "../finance/billSchedule";
import { formatDateKey, formatMoney } from "../settings/preferences";
import { upcomingHomePayments, type HomePaymentItem } from "./homePaymentModel";

export function HomePayments({ items, onOpen, loading = false, unavailable = false }: {
  items: HomePaymentItem[]; onOpen: () => void; loading?: boolean; unavailable?: boolean;
}) {
  return <section className="dashboard-section" aria-label="Upcoming payments">
    <div className="dashboard-section-heading"><div><p className="text-eyebrow">FINANCIAL PLANNING</p><h2>Upcoming payments</h2></div>
      <button className="dashboard-more-link" type="button" onClick={onOpen}>Finance</button>
    </div>
    <Card className="dashboard-task-list" padding="compact">
      {loading || unavailable || !items.length
        ? <p className="home-payments-empty">{loading ? "Loading payments…" : unavailable ? "Payments are unavailable right now." : "No unpaid bills or loan payments due in the next 7 days."}</p>
        : <>{items.slice(0, 5).map((item) => <div className="dashboard-payment-row" key={item.id}>
          <div><strong>{item.name}</strong><span>{item.kind} · {formatDateKey(item.dueDate)}</span></div>
          <strong>{formatMoney(item.amountSen)}</strong>
        </div>)}{items.length > 5 && <button className="dashboard-more-link" type="button" onClick={onOpen}>View {items.length - 5} more in Finance</button>}</>}
    </Card>
  </section>;
}

export function ConnectedHomePayments({ userId, onOpen }: { userId: string; onOpen: () => void }) {
  const [bills, setBills] = useState<LifeBill[]>([]);
  const [payments, setPayments] = useState<BillPayment[]>([]);
  const [loans, setLoans] = useState<LifeLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const ready = new Set<string>();
    setLoading(true);
    setUnavailable(false);
    const finish = (key: string) => { ready.add(key); if (ready.size === 3) setLoading(false); };
    const fail = (key: string) => { setUnavailable(true); finish(key); };
    const stopBills = subscribeToBills(userId, (value) => { setBills(value); finish("bills"); }, () => fail("bills"));
    const stopPayments = subscribeToBillPayments(userId, (value) => { setPayments(value); finish("payments"); }, () => fail("payments"));
    const stopLoans = subscribeToLoans(userId, (value) => { setLoans(value); finish("loans"); }, () => fail("loans"));
    return () => { stopBills(); stopPayments(); stopLoans(); };
  }, [userId]);
  return <HomePayments items={upcomingHomePayments(bills, payments, loans, billToday())} onOpen={onOpen} loading={loading} unavailable={unavailable} />;
}
