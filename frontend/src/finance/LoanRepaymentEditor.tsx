import { formatDateKey } from "../settings/preferences";
import { useState, type FormEvent } from "react";
import { Button, Card } from "../components/ui";
import type { LifeAccount } from "./accountRepository";
import { billToday, validBillDate } from "./billSchedule";
import { parseLoanAmount } from "./loanModel";
import type { LifeLoan } from "./loanRepository";
import { planLoanRepayment } from "./loanRepaymentModel";

export function LoanRepaymentEditor({ loan, accounts, saving, onSave, onCancel }: {
  loan: LifeLoan; accounts: LifeAccount[]; saving: boolean;
  onSave: (input: { amountSen: number; principalSen: number; accountId: string; paymentDate: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const activeAccounts = accounts.filter((account) => !account.archived);
  const [amount, setAmount] = useState((loan.installmentSen / 100).toFixed(2));
  const [principal, setPrincipal] = useState("");
  const [accountId, setAccountId] = useState(activeAccounts.some((account) => account.id === loan.paymentAccountId) ? loan.paymentAccountId ?? "" : activeAccounts[0]?.id ?? "");
  const [paymentDate, setPaymentDate] = useState(billToday);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountSen = parseLoanAmount(amount);
    const principalSen = parseLoanAmount(principal, true);
    if (amountSen === null || principalSen === null) return setError("Enter the payment and its principal portion in MYR.");
    if (!activeAccounts.some((account) => account.id === accountId)) return setError("Choose an active payment account.");
    if (!validBillDate(paymentDate)) return setError("Choose a valid payment date.");
    try { planLoanRepayment(loan, { dueDate: loan.nextDueDate, amountSen, principalSen }); }
    catch (value) { return setError(value instanceof Error ? value.message : "Check the repayment details."); }
    setError("");
    await onSave({ amountSen, principalSen, accountId, paymentDate });
  }

  return <Card className="finance-bill-editor">
    <div><h3>Record repayment · {loan.name}</h3><p>Scheduled due {formatDateKey(loan.nextDueDate)}</p></div>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Total paid (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setAmount(event.target.value)} required value={amount} /></div></label>
      <label className="task-field"><span>Principal portion (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setPrincipal(event.target.value)} placeholder="From lender statement" required value={principal} /></div></label>
      <label className="task-field"><span>Paid from</span><select onChange={(event) => setAccountId(event.target.value)} required value={accountId}>{!activeAccounts.length && <option value="">No active accounts</option>}{activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
      <label className="task-field"><span>Payment date</span><input onChange={(event) => setPaymentDate(event.target.value)} required type="date" value={paymentDate} /></label>
      <p className="account-privacy-note">The remaining amount is recorded as interest. Use your lender statement for the principal portion.</p>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving || !activeAccounts.length} type="submit" variant="secondary">Confirm repayment</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}
