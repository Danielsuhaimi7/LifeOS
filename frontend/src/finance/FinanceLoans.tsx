import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../auth/FirebaseAuthProvider";
import { Button, Card } from "../components/ui";
import type { LifeAccount } from "./accountRepository";
import { billToday } from "./billSchedule";
import { loanStatus, parseLoanAmount, validateLoan, type LoanFrequency, type LoanInput } from "./loanModel";
import { saveLoan, setLoanArchived, subscribeToLoans, type LifeLoan } from "./loanRepository";

const frequencyLabels: Record<LoanFrequency, string> = { weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };

function currency(sen: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(sen / 100);
}

function displayDate(date: string) { return date.split("-").reverse().join("/"); }

function LoanEditor({ loan, accounts, saving, onSave, onCancel }: {
  loan: LifeLoan | null; accounts: LifeAccount[]; saving: boolean;
  onSave: (input: LoanInput) => Promise<void>; onCancel: () => void;
}) {
  const [name, setName] = useState(loan?.name ?? "");
  const [lender, setLender] = useState(loan?.lender ?? "");
  const [original, setOriginal] = useState(loan ? (loan.originalPrincipalSen / 100).toFixed(2) : "");
  const [outstanding, setOutstanding] = useState(loan ? (loan.outstandingPrincipalSen / 100).toFixed(2) : "");
  const [installment, setInstallment] = useState(loan ? (loan.installmentSen / 100).toFixed(2) : "");
  const [frequency, setFrequency] = useState<LoanFrequency>(loan?.frequency ?? "monthly");
  const [nextDueDate, setNextDueDate] = useState(loan?.nextDueDate ?? billToday());
  const [paymentAccountId, setPaymentAccountId] = useState(loan?.paymentAccountId ?? "");
  const [error, setError] = useState("");
  const availableAccounts = accounts.filter((account) => !account.archived || account.id === loan?.paymentAccountId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const originalPrincipalSen = parseLoanAmount(original);
    const outstandingPrincipalSen = parseLoanAmount(outstanding, true);
    const installmentSen = parseLoanAmount(installment);
    if (originalPrincipalSen === null || outstandingPrincipalSen === null || installmentSen === null) {
      return setError("Enter valid MYR amounts with up to two decimal places.");
    }
    const input: LoanInput = {
      name: name.trim(), lender: lender.trim() || null, originalPrincipalSen, outstandingPrincipalSen,
      installmentSen, frequency, nextDueDate, paymentAccountId: paymentAccountId || null, archived: loan?.archived ?? false,
    };
    const validation = validateLoan(input);
    if (validation) return setError(validation);
    setError("");
    await onSave(input);
  }

  return <Card className="finance-bill-editor">
    <h3>{loan ? "Edit loan" : "Add a loan"}</h3>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Loan name</span><input maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="e.g. Car loan" required value={name} /></label>
      <label className="task-field"><span>Lender (optional)</span><input maxLength={80} onChange={(event) => setLender(event.target.value)} value={lender} /></label>
      <label className="task-field"><span>Original principal (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setOriginal(event.target.value)} required value={original} /></div></label>
      <label className="task-field"><span>Outstanding principal (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setOutstanding(event.target.value)} required value={outstanding} /></div></label>
      <label className="task-field"><span>Installment amount (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setInstallment(event.target.value)} required value={installment} /></div></label>
      <label className="task-field"><span>Payment frequency</span><select onChange={(event) => setFrequency(event.target.value as LoanFrequency)} value={frequency}>{Object.entries(frequencyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="task-field"><span>Next payment date</span><input onChange={(event) => setNextDueDate(event.target.value)} required type="date" value={nextDueDate} /></label>
      <label className="task-field"><span>Payment account (optional)</span><select onChange={(event) => setPaymentAccountId(event.target.value)} value={paymentAccountId}><option value="">No default account</option>{availableAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}{account.archived ? " (archived)" : ""}</option>)}</select></label>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving} type="submit" variant="secondary">{loan ? "Save loan" : "Add loan"}</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}

export function FinanceLoans({ accounts, onError }: { accounts: LifeAccount[]; onError: (error: unknown) => void }) {
  const { user } = useAuth();
  const [loans, setLoans] = useState<LifeLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<{ loan: LifeLoan | null } | null>(null);
  const [archived, setArchived] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<string | null>(null);
  const today = billToday();

  useEffect(() => {
    if (!user) { setLoans([]); setLoading(false); return; }
    setLoading(true);
    return subscribeToLoans(user.uid, (items) => { setLoans(items); setLoading(false); }, (error) => { onError(error); setLoading(false); });
  }, [user, onError]);

  const visible = useMemo(() => loans.filter((loan) => loan.archived === archived)
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate) || a.name.localeCompare(b.name)), [loans, archived]);
  const total = loans.filter((loan) => !loan.archived).reduce((sum, loan) => sum + loan.outstandingPrincipalSen, 0);

  async function save(input: LoanInput) {
    if (!user) return;
    setSaving(true);
    try { await saveLoan(user.uid, input, editor?.loan?.id); setEditor(null); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }

  async function archive(loan: LifeLoan) {
    if (!user) return;
    setSaving(true);
    try { await setLoanArchived(user.uid, loan.id, !loan.archived); setPendingArchive(null); }
    catch (error) { onError(error); }
    finally { setSaving(false); }
  }

  return <section className="finance-planning" aria-label="Loans">
    <div className="finance-section-heading"><div><p className="text-eyebrow">TRACK YOUR BORROWING</p><h2>Loans</h2></div><Button onClick={() => setEditor({ loan: null })} variant="secondary">＋ Add loan</Button></div>
    {editor && <LoanEditor key={editor.loan?.id ?? "new"} loan={editor.loan} accounts={accounts} saving={saving} onSave={save} onCancel={() => setEditor(null)} />}
    <Card className="finance-bill-editor"><span className="account-balance-label">Active outstanding principal</span><strong className="account-balance">{currency(total)}</strong></Card>
    <div className="finance-category-actions"><Button onClick={() => { setArchived(false); setPendingArchive(null); }} variant={archived ? "ghost" : "secondary"}>Active</Button><Button onClick={() => { setArchived(true); setPendingArchive(null); }} variant={archived ? "secondary" : "ghost"}>Archived</Button></div>
    {loading ? <p className="finance-planning-empty">Loading loans…</p> : !visible.length ? <Card className="finance-empty finance-empty--compact"><p>{archived ? "No archived loans." : "No loans yet. Add a loan to track its balance and installments."}</p></Card> : <div className="finance-budget-list">{visible.map((loan) => {
      const account = accounts.find((item) => item.id === loan.paymentAccountId);
      return <Card className="finance-budget-row" key={loan.id}><div className="finance-budget-row-heading"><div>
        <strong>{loan.name} · {loanStatus(loan, today)}</strong>
        <span>{currency(loan.outstandingPrincipalSen)} outstanding of {currency(loan.originalPrincipalSen)}</span>
        <span>{currency(loan.installmentSen)} · {frequencyLabels[loan.frequency]} · Next due {displayDate(loan.nextDueDate)}</span>
        {loan.lender && <span>Lender · {loan.lender}</span>}
        {account && <span>Payment account · {account.name}</span>}
      </div><div className="finance-category-actions"><Button onClick={() => setEditor({ loan })} variant="ghost">Edit</Button>
        {pendingArchive === loan.id ? <><span>{loan.archived ? "Restore loan?" : "Archive loan?"}</span><Button disabled={saving} onClick={() => void archive(loan)} variant="ghost">Confirm</Button><Button onClick={() => setPendingArchive(null)} variant="ghost">Cancel</Button></> : <Button onClick={() => setPendingArchive(loan.id)} variant="ghost">{loan.archived ? "Restore" : "Archive"}</Button>}
      </div></div><progress aria-label={`${loan.name} principal repaid`} max={loan.originalPrincipalSen} value={loan.originalPrincipalSen - loan.outstandingPrincipalSen} /></Card>;
    })}</div>}
  </section>;
}
