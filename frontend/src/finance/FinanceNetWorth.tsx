import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { subscribeToAssets, type LifeAsset } from "./assetRepository";
import { subscribeToLoans, type LifeLoan } from "./loanRepository";
import { calculateNetWorth } from "./netWorthModel";
import { NetWorthSummary } from "./NetWorthSummary";
import type { LifeAccount } from "./accountRepository";
import type { LifeTransaction } from "./transactionRepository";

export function FinanceNetWorth({ accounts, transactions, unavailable, onError }: {
  accounts: LifeAccount[]; transactions: LifeTransaction[]; unavailable: boolean; onError: (error: unknown) => void;
}) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<LifeAsset[]>([]);
  const [loans, setLoans] = useState<LifeLoan[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user) { setAssets([]); setLoans([]); setReady(false); return; }
    setReady(false); setFailed(false);
    const loaded = new Set<string>();
    const mark = (key: string) => { loaded.add(key); if (loaded.size === 2) setReady(true); };
    const fail = (key: string, error: unknown) => { setFailed(true); onError(error); mark(key); };
    const stopAssets = subscribeToAssets(user.uid, (items) => { setAssets(items); mark("assets"); }, (error) => fail("assets", error));
    const stopLoans = subscribeToLoans(user.uid, (items) => { setLoans(items); mark("loans"); }, (error) => fail("loans", error));
    return () => { stopAssets(); stopLoans(); };
  }, [user, onError]);
  const worth = useMemo(() => calculateNetWorth(accounts, transactions, assets, loans), [accounts, transactions, assets, loans]);
  if (unavailable || failed) return <p className="finance-planning-empty">Net worth is unavailable until all finance data can be loaded.</p>;
  if (!ready) return <p className="finance-planning-empty">Loading net worth…</p>;
  return <NetWorthSummary worth={worth} />;
}
