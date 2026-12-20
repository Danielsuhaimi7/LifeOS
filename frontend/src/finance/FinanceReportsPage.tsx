import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { dateInputValue } from "../tasks/taskRepository";
import { subscribeToCategories, subscribeToTransactions, type LifeCategory, type LifeTransaction } from "./transactionRepository";
import { subscribeToLoans, type LifeLoan } from "./loanRepository";
import { subscribeToLoanRepayments, type LoanRepayment } from "./loanRepaymentRepository";
import { FinancialReport } from "./FinancialReport";

export function FinanceReportsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<LifeTransaction[]>([]);
  const [categories, setCategories] = useState<LifeCategory[]>([]);
  const [loans, setLoans] = useState<LifeLoan[]>([]);
  const [repayments, setRepayments] = useState<LoanRepayment[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user) return;
    setReady(false); setFailed(false);
    const loaded = new Set<string>();
    const mark = (key: string) => { loaded.add(key); if (loaded.size === 4) setReady(true); };
    const fail = (key: string) => { setFailed(true); mark(key); };
    const stops = [
      subscribeToTransactions(user.uid, (items) => { setTransactions(items); mark("transactions"); }, () => fail("transactions")),
      subscribeToCategories(user.uid, (items) => { setCategories(items); mark("categories"); }, () => fail("categories")),
      subscribeToLoans(user.uid, (items) => { setLoans(items); mark("loans"); }, () => fail("loans")),
      subscribeToLoanRepayments(user.uid, (items) => { setRepayments(items); mark("repayments"); }, () => fail("repayments")),
    ];
    return () => stops.forEach((stop) => stop());
  }, [user]);
  const rows = useMemo(() => transactions.map((item) => ({ kind: item.kind, amountSen: item.amountSen, date: dateInputValue(item.occurredAt),
    category: categories.find((category) => category.id === item.categoryId)?.name ?? "Uncategorized" })), [transactions, categories]);
  const payments = useMemo(() => repayments.map((item) => ({ id: item.id, loanName: loans.find((loan) => loan.id === item.loanId)?.name ?? "Loan",
    date: item.paymentDate, amountSen: item.amountSen, principalSen: item.principalSen })), [repayments, loans]);
  return <div className="finance-page"><NavLink className="finance-back-link" to="/finance">← Finance overview</NavLink>
    {failed ? <p role="alert" className="tasks-error">Financial reports could not load all required records.</p> : !ready ? <p>Loading financial reports…</p> :
      <FinancialReport transactions={rows} repayments={payments} />}
  </div>;
}
