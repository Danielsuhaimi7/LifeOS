import { formatDateKey } from "../settings/preferences";
import { useState, type FormEvent } from "react";
import { Button, Card } from "../components/ui";
import { billToday, validBillDate } from "./billSchedule";
import type { LifeBill } from "./billRepository";
import type { LifeAccount } from "./accountRepository";
import type { LifeCategory } from "./transactionRepository";

export function BillPaymentEditor({ bill, dueDate, accounts, categories, saving, onSave, onCancel }: {
  bill: LifeBill; dueDate: string; accounts: LifeAccount[]; categories: LifeCategory[]; saving: boolean;
  onSave: (input: { amountSen: number; accountId: string; categoryId: string | null; paymentDate: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const activeAccounts = accounts.filter((account) => !account.archived);
  const activeCategories = categories.filter((category) => category.kind === "expense" && !category.archived);
  const [amount, setAmount] = useState((bill.amountSen / 100).toFixed(2));
  const [accountId, setAccountId] = useState(activeAccounts[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(activeCategories.some((item) => item.id === bill.categoryId) ? bill.categoryId ?? "" : "");
  const [paymentDate, setPaymentDate] = useState(billToday);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d+(?:\.\d{1,2})?$/.test(amount.trim())) return setError("Enter an amount with up to two decimal places.");
    const [whole, fraction = ""] = amount.trim().split(".");
    const amountSen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    if (!Number.isSafeInteger(amountSen) || amountSen <= 0 || amountSen > 9999999999) return setError("Enter a valid payment amount.");
    if (!activeAccounts.some((account) => account.id === accountId)) return setError("Choose an active account.");
    if (!validBillDate(paymentDate)) return setError("Choose a valid payment date.");
    setError("");
    await onSave({ amountSen, accountId, categoryId: categoryId || null, paymentDate });
  }

  return <Card className="finance-bill-editor">
    <div><h3>Record payment · {bill.name}</h3><p>Due {formatDateKey(dueDate)}</p></div>
    <form className="finance-bill-form" onSubmit={(event) => void submit(event)}>
      <label className="task-field"><span>Paid amount (MYR)</span><div className="account-amount-input"><span>RM</span><input inputMode="decimal" onChange={(event) => setAmount(event.target.value)} required value={amount} /></div></label>
      <label className="task-field"><span>Paid from</span><select onChange={(event) => setAccountId(event.target.value)} required value={accountId}>{!activeAccounts.length && <option value="">No active accounts</option>}{activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
      <label className="task-field"><span>Payment date</span><input onChange={(event) => setPaymentDate(event.target.value)} required type="date" value={paymentDate} /></label>
      <label className="task-field"><span>Expense category</span><select onChange={(event) => setCategoryId(event.target.value)} value={categoryId}><option value="">No category</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      {error && <p className="task-form-error" role="alert">{error}</p>}
      <div className="finance-category-actions"><Button disabled={saving || !activeAccounts.length} type="submit" variant="secondary">Confirm payment</Button><Button onClick={onCancel} variant="ghost">Cancel</Button></div>
    </form>
  </Card>;
}
