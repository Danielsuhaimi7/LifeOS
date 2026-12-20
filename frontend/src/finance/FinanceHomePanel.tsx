import { formatDateKey } from "../settings/preferences";
import { Button, Card } from "../components/ui";
import { financeMoney } from "./TransactionLedger";
import type { LedgerEntry } from "./transactionSummary";
import { accountBalanceSen } from "./accountBalance";
import type { AccountType } from "./accountRepository";

export type FinanceDestination = "bills" | "savings" | "net-worth";
export function availableFunds(accounts: { id: string; type: AccountType; openingBalanceSen: number; archived: boolean }[], transactions: Parameters<typeof accountBalanceSen>[3]) {
  return accounts.filter((account) => !account.archived && (account.type === "cash" || account.type === "bank"))
    .reduce((sum, account) => sum + accountBalanceSen(account.id, account.type, account.openingBalanceSen, transactions), 0);
}

export function FinanceHomePanel({ available, income, expense, accounts, transactions, onSection, onFinance }: {
  available: number; income: number; expense: number;
  accounts: { id: string; name: string; type: AccountType; openingBalanceSen: number; archived: boolean }[];
  transactions: Parameters<typeof accountBalanceSen>[3];
  onSection: (section: FinanceDestination) => void; onFinance: () => void;
}) {
  return <section className="dashboard-finance-overview home-finance-panel" aria-label="Finance overview">
    <div className="dashboard-finance-heading"><div><p className="text-eyebrow">YOUR MONEY</p><h2>Finance overview</h2></div><Button onClick={onFinance} variant="ghost">Open Finance ↗</Button></div>
    <div className="home-finance-balance"><span>Available funds</span><strong>{financeMoney(available)}</strong><small>Active cash and bank balances</small></div>
    <div className="home-account-grid">{accounts.filter((account) => !account.archived).map((account) => <Card key={account.id}>
      <span>{account.name}</span><strong>{financeMoney(accountBalanceSen(account.id, account.type, account.openingBalanceSen, transactions))}</strong>
      <small>{account.type === "creditCard" ? "Amount owed" : account.type === "bank" ? "Bank balance" : account.type === "cash" ? "Cash balance" : "Account balance"}</small>
    </Card>)}</div>
    {!accounts.some((account) => !account.archived) && <p className="account-privacy-note">No active accounts yet.</p>}
    <div className="home-finance-month"><div><span>Income this month</span><strong className="ledger-positive">{financeMoney(income)}</strong></div><div><span>Spent this month</span><strong className="ledger-negative">{financeMoney(expense)}</strong></div></div>
    <div className="home-finance-actions home-finance-links"><Button onClick={() => onSection("bills")} variant="ghost">Bills</Button><Button onClick={() => onSection("savings")} variant="ghost">Savings</Button><Button onClick={() => onSection("net-worth")} variant="ghost">Net worth</Button></div>
  </section>;
}

export function RecentTransactions({ entries, onOpen }: { entries: LedgerEntry[]; onOpen: () => void }) {
  const recent = [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  return <section className="dashboard-section home-recent" aria-label="Recent transactions">
    <div className="dashboard-section-heading"><div><p className="text-eyebrow">INCOME AND SPENDING</p><h2>Recent transactions</h2></div><Button onClick={onOpen} variant="ghost">View all</Button></div>
    <Card className="ledger-day-card">{recent.length ? recent.map((entry) => <div className="ledger-row" key={entry.id}>
      <span className={`transaction-kind-mark is-${entry.kind}`} aria-hidden="true">{entry.kind === "income" ? "↙" : entry.kind === "expense" ? "↗" : "⇄"}</span>
      <div className="finance-transaction-main"><strong>{entry.memo || entry.category}</strong><span>{formatDateKey(entry.date)} · {entry.account}</span></div>
      <strong className={`finance-transaction-amount is-${entry.kind}`}>{entry.kind === "expense" ? "−" : entry.kind === "income" ? "+" : "↔ "}{financeMoney(entry.amountSen)}</strong>
    </div>) : <p>No transactions yet.</p>}</Card>
  </section>;
}
