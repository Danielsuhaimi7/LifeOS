import { TransactionDetailPage } from "../finance/TransactionDetailPage";
import { useEffect, useState } from "react";
import { Button, Card } from "../components/ui";
import { accountBalanceSen } from "../finance/accountBalance";
import { billToday, firstUnpaidBillOccurrence, validBillDate, type BillFrequency } from "../finance/billSchedule";
import { parseLoanAmount, validateLoan } from "../finance/loanModel";
import { savingsProgress, validateSavingsGoal } from "../finance/savingsModel";
import { assetTypes, assetTypeLabels, parseAssetValue, validateAsset, type AssetType } from "../finance/assetModel";
import { calculateNetWorth } from "../finance/netWorthModel";
import { NetWorthSummary } from "../finance/NetWorthSummary";
import { TransactionLedger } from "../finance/TransactionLedger";
import type { FinanceDestination } from "../finance/FinanceHomePanel";
import { MoneyAllocation } from "../finance/MoneyAllocation";
import type { LedgerEntry, LedgerKind } from "../finance/transactionSummary";
import { FinancialReport } from "../finance/FinancialReport";
import { LocalEditor, LocalEmpty, LocalHeading, LocalRow, RecordActions, amount, dateLabel, money, options, removeRecord, replaceRecord, type Action, type Field, type Values } from "./LocalControls";
import { localId, recordLocalBillPayment, recordLocalRepayment, reverseLocalRepayment, type LocalAccount, type LocalData, type LocalLoan } from "./localModel.ts";
import { updateLocalData } from "./localStore";
import { archivedCategory, categorySuggestions, useCatalog } from "../categories/categoryCatalog";

type Tab = "Accounts" | "Transactions" | "Bills" | "Loans" | "Savings" | "Assets" | "Reports";
export type LocalFinanceTarget = FinanceDestination | LedgerKind | "transactions" | "loans" | "reports" | "allocation";
type EditorKind = "account" | "transaction" | "bill" | "billPayment" | "loan" | "repayment" | "goal" | "contribution" | "asset";
const tabs: Tab[] = ["Accounts", "Transactions", "Bills", "Loans", "Savings", "Assets", "Reports"];
const nameField: Field = { name: "name", label: "Name", required: true, maxLength: 80 };
const amountField: Field = { name: "amount", label: "Amount (MYR)", type: "number", required: true };
const dateField: Field = { name: "date", label: "Date", type: "date", required: true };
const frequencyField: Field = { name: "frequency", label: "Repeats", type: "select", required: true, options: options(["once", "weekly", "monthly", "yearly"]) };
const fixed = (sen: number) => (sen / 100).toFixed(2);
function required(value: string) { if (!value.trim()) throw new Error("Enter a name."); return value.trim(); }
function date(value: string) { if (!validBillDate(value)) throw new Error("Choose a valid date."); return value; }

export function LocalFinance({ data, act, initialTarget }: { data: LocalData; act: Action; initialTarget?: LocalFinanceTarget }) {
  const catalog = useCatalog("local");
  const quickKind = initialTarget === "income" || initialTarget === "expense" || initialTarget === "transfer" ? initialTarget : undefined;
  const [tab, setTab] = useState<Tab>(quickKind || initialTarget === "transactions" ? "Transactions" : initialTarget === "bills" ? "Bills" : initialTarget === "loans" ? "Loans" : initialTarget === "reports" ? "Reports" : initialTarget === "savings" ? "Savings" : "Accounts");
  const [newKind, setNewKind] = useState<LedgerKind>(quickKind ?? "expense");
  const [editor, setEditor] = useState<{ kind: EditorKind; id: string; dueDate?: string } | null>(quickKind && data.accounts.some((item) => !item.archived) ? { kind: "transaction", id: "new" } : null);
  useEffect(() => {
    if (initialTarget === "net-worth") document.getElementById("net-worth")?.scrollIntoView();
    if (initialTarget === "allocation") document.getElementById("allocation")?.scrollIntoView();
  }, [initialTarget]);
  const activeAccounts = data.accounts.filter((item) => !item.archived);
  const accountOptions = activeAccounts.map((item) => ({ value: item.id, label: item.name }));
  const accountField: Field = { name: "accountId", label: "Account", type: "select", required: true, options: accountOptions };
  const accountName = (id: string | null) => data.accounts.find((item) => item.id === id)?.name ?? "Account";
  const account = editor?.kind === "account" ? data.accounts.find((item) => item.id === editor.id) : undefined;
  const transaction = editor?.kind === "transaction" ? data.transactions.find((item) => item.id === editor.id) : undefined;
  const bill = editor && ["bill", "billPayment"].includes(editor.kind) ? data.bills.find((item) => item.id === editor.id) : undefined;
  const loan = editor && ["loan", "repayment"].includes(editor.kind) ? data.loans.find((item) => item.id === editor.id) : undefined;
  const goal = editor && ["goal", "contribution"].includes(editor.kind) ? data.goals.find((item) => item.id === editor.id) : undefined;
  const asset = editor?.kind === "asset" ? data.assets.find((item) => item.id === editor.id) : undefined;
  function open(kind: EditorKind, id = "new", transactionKind: LedgerKind = "expense") {
    let dueDate: string | undefined;
    if (kind === "billPayment") {
      const bill = data.bills.find((item) => item.id === id);
      if (bill) dueDate = firstUnpaidBillOccurrence(bill.dueDate, bill.frequency, new Set(data.billPayments.filter((item) => item.billId === id).map((item) => item.dueDate)))?.date;
    }
    if (kind === "repayment") dueDate = data.loans.find((item) => item.id === id)?.nextDueDate;
    setNewKind(transactionKind); setEditor({ kind, id, dueDate });
  }
  function switchTab(next: Tab) { setTab(next); setEditor(null); }

  function editorFields(): Field[] {
    switch (editor?.kind) {
      case "account": return [nameField, { name: "type", label: "Account type", type: "select", options: options(["cash", "bank", "investment", "creditCard", "other"]) }, { name: "opening", label: "Opening balance (MYR)", type: "number", required: true }];
      case "transaction": return [{ name: "kind", label: "Type", type: "select", options: options(["expense", "income", "transfer"]) }, amountField, accountField, { name: "toAccountId", label: "Destination for transfers", type: "select", options: [{ value: "", label: "None" }, ...accountOptions] }, dateField, { name: "category", label: "Category", maxLength: 60, suggestions: [...categorySuggestions(catalog, "expense"), ...categorySuggestions(catalog, "income")] }, { name: "memo", label: "Note", maxLength: 1000 }];
      case "bill": return [nameField, amountField, { name: "dueDate", label: "First due date", type: "date", required: true }, frequencyField, { name: "category", label: "Expense category", maxLength: 60, suggestions: categorySuggestions(catalog, "expense") }];
      case "billPayment": return [amountField, accountField, dateField];
      case "loan": return [nameField, { name: "lender", label: "Lender" }, { name: "original", label: "Original principal (MYR)", type: "number", required: true }, { name: "outstanding", label: "Outstanding principal (MYR)", type: "number", required: true }, { name: "installment", label: "Installment (MYR)", type: "number", required: true }, { ...frequencyField, options: options(["weekly", "monthly", "yearly"]) }, { name: "nextDueDate", label: "Next due date", type: "date", required: true }, { name: "paymentAccountId", label: "Default payment account", type: "select", options: [{ value: "", label: "None" }, ...accountOptions] }];
      case "repayment": return [amountField, { name: "principal", label: "Principal portion (MYR)", type: "number", required: true }, accountField, dateField];
      case "goal": return [nameField, { name: "target", label: "Target (MYR)", type: "number", required: true }, { name: "targetDate", label: "Target date", type: "date" }];
      case "contribution": return [amountField, dateField, { name: "note", label: "Note", maxLength: 500 }];
      case "asset": return [nameField, { name: "type", label: "Asset type", type: "select", options: assetTypes.map((type) => ({ value: type, label: assetTypeLabels[type] })) }, { name: "value", label: "Estimated value (MYR)", type: "number", required: true }, { name: "valuedOn", label: "Valuation date", type: "date", required: true }, { name: "note", label: "Note", maxLength: 500 }];
      default: return [];
    }
  }
  function initial(): Values {
    const base = { date: billToday(), accountId: activeAccounts[0]?.id ?? "" };
    if (account) return { ...base, name: account.name, type: account.type, opening: fixed(account.openingBalanceSen) };
    if (transaction) return { ...base, kind: transaction.kind, amount: fixed(transaction.amountSen), accountId: transaction.accountId, toAccountId: transaction.toAccountId ?? "", date: transaction.date, category: transaction.category, memo: transaction.memo };
    if (bill) return { ...base, name: bill.name, amount: fixed(bill.amountSen), dueDate: bill.dueDate, frequency: bill.frequency, category: bill.category };
    if (loan) return { ...base, name: loan.name, lender: loan.lender ?? "", original: fixed(loan.originalPrincipalSen), outstanding: fixed(loan.outstandingPrincipalSen), installment: fixed(loan.installmentSen), amount: fixed(loan.installmentSen), frequency: loan.frequency, nextDueDate: loan.nextDueDate, paymentAccountId: loan.paymentAccountId ?? "", accountId: loan.paymentAccountId && activeAccounts.some((a) => a.id === loan.paymentAccountId) ? loan.paymentAccountId : base.accountId };
    if (goal) return { ...base, name: goal.name, target: fixed(goal.targetSen), targetDate: goal.targetDate ?? "" };
    if (asset) return { ...base, name: asset.name, type: asset.type, value: fixed(asset.valueSen), valuedOn: asset.valuedOn, note: asset.note ?? "" };
    if (editor?.kind === "asset") return { ...base, type: "property", valuedOn: billToday() };
    return { ...base, type: "bank", opening: "0.00", kind: newKind, frequency: editor?.kind === "loan" ? "monthly" : "once", dueDate: billToday(), nextDueDate: billToday() };
  }
  function save(values: Values) {
    if (!editor) return;
    const { kind, id } = editor;
    if (kind === "transaction" && (values.kind === "income" || values.kind === "expense") &&
      archivedCategory(catalog, values.kind, values.category ?? "") &&
      !(transaction?.kind === values.kind && transaction.category.trim().toLocaleLowerCase() === (values.category ?? "").trim().toLocaleLowerCase()))
      throw new Error("Restore this category in Settings before assigning it.");
    if (kind === "bill" && archivedCategory(catalog, "expense", values.category ?? "") &&
      bill?.category.trim().toLocaleLowerCase() !== (values.category ?? "").trim().toLocaleLowerCase())
      throw new Error("Restore this category in Settings before assigning it.");
    updateLocalData((draft) => {
      const recordId = id === "new" ? localId() : id;
      switch (kind) {
        case "asset": {
          const valueSen = parseAssetValue(values.value);
          if (valueSen === null) throw new Error("Enter a valid MYR value.");
          const next = { id: recordId, name: required(values.name), type: values.type as AssetType, valueSen, valuedOn: values.valuedOn, note: values.note.trim() || null, archived: asset?.archived ?? false };
          const error = validateAsset(next);
          if (error) throw new Error(error);
          replaceRecord(draft.assets, next);
          break;
        }
        case "account": {
          const opening = Number(values.opening);
          const openingBalanceSen = Math.round(opening * 100);
          if (!Number.isFinite(opening) || !Number.isSafeInteger(openingBalanceSen) || Math.abs(openingBalanceSen) > 9999999999) throw new Error("Enter a valid opening balance.");
          replaceRecord(draft.accounts, { id: recordId, name: required(values.name), type: values.type as LocalAccount["type"], openingBalanceSen, archived: account?.archived ?? false });
          break;
        }
        case "transaction": {
          const kind = values.kind as "income" | "expense" | "transfer";
          if (!draft.accounts.some((item) => item.id === values.accountId && !item.archived)) throw new Error("Choose an active account.");
          if (kind === "transfer" && (values.toAccountId === values.accountId || !draft.accounts.some((item) => item.id === values.toAccountId && !item.archived))) throw new Error("Choose a different active destination.");
          replaceRecord(draft.transactions, { id: recordId, kind, amountSen: amount(values.amount), accountId: values.accountId, toAccountId: kind === "transfer" ? values.toAccountId : null, date: date(values.date), category: kind === "transfer" ? "" : values.category.trim(), memo: values.memo.trim() });
          break;
        }
        case "bill": {
          const hasPayments = draft.billPayments.some((item) => item.billId === recordId);
          if (hasPayments && bill && (bill.dueDate !== values.dueDate || bill.frequency !== values.frequency)) throw new Error("Reverse bill payments before changing the schedule.");
          replaceRecord(draft.bills, { id: recordId, name: required(values.name), amountSen: amount(values.amount), dueDate: date(values.dueDate), frequency: values.frequency as BillFrequency, category: values.category.trim(), archived: bill?.archived ?? false });
          break;
        }
        case "billPayment":
          if (!editor.dueDate) throw new Error("Reopen the bill payment form.");
          recordLocalBillPayment(draft, { billId: id, dueDate: editor.dueDate, accountId: values.accountId, amountSen: amount(values.amount), date: date(values.date) }, { payment: localId(), transaction: localId() });
          break;
        case "loan": {
          const originalPrincipalSen = parseLoanAmount(values.original);
          const outstandingPrincipalSen = parseLoanAmount(values.outstanding, true);
          if (originalPrincipalSen === null || outstandingPrincipalSen === null) throw new Error("Enter valid principal amounts.");
          const next: LocalLoan = { ...loan, id: recordId, name: required(values.name), lender: values.lender.trim() || null, originalPrincipalSen, outstandingPrincipalSen, installmentSen: amount(values.installment), frequency: values.frequency as LocalLoan["frequency"], nextDueDate: date(values.nextDueDate), paymentAccountId: values.paymentAccountId || null, archived: loan?.archived ?? false };
          const error = validateLoan(next);
          if (error) throw new Error(error);
          if (loan?.lastRepaymentId && (loan.originalPrincipalSen !== next.originalPrincipalSen || loan.outstandingPrincipalSen !== next.outstandingPrincipalSen || loan.frequency !== next.frequency || loan.nextDueDate !== next.nextDueDate)) throw new Error("Reverse repayments before changing principal or schedule.");
          replaceRecord(draft.loans, next);
          break;
        }
        case "repayment":
          if (!editor.dueDate) throw new Error("Reopen the repayment form.");
          recordLocalRepayment(draft, { loanId: id, dueDate: editor.dueDate, accountId: values.accountId, amountSen: amount(values.amount), principalSen: parseLoanAmount(values.principal, true) ?? -1, date: date(values.date) }, { repayment: localId(), transaction: localId() });
          break;
        case "goal": {
          const next = { id: recordId, name: required(values.name), targetSen: amount(values.target), targetDate: values.targetDate ? date(values.targetDate) : null, archived: goal?.archived ?? false, savedSen: goal?.savedSen ?? 0 };
          const error = validateSavingsGoal(next);
          if (error) throw new Error(error);
          replaceRecord(draft.goals, next);
          break;
        }
        case "contribution": {
          const current = draft.goals.find((item) => item.id === id && !item.archived);
          if (!current) throw new Error("Choose an active savings goal.");
          const amountSen = amount(values.amount);
          if (current.savedSen + amountSen > 9999999999) throw new Error("Savings balance is too large.");
          current.savedSen += amountSen;
          draft.contributions.push({ id: localId(), goalId: id, amountSen, date: date(values.date), note: values.note.trim() });
          break;
        }
      }
    });
    setEditor(null);
  }
  function toggle(collection: "accounts" | "bills" | "loans" | "goals" | "assets", id: string) {
    act(() => updateLocalData((draft) => { const item = draft[collection].find((entry) => entry.id === id); if (item) item.archived = !item.archived; }));
  }
  function reverseBill(id: string) {
    if (!window.confirm("Reverse this bill payment and its expense?")) return;
    act(() => updateLocalData((draft) => {
      const payment = draft.billPayments.find((item) => item.id === id);
      if (!payment) throw new Error("Payment not found.");
      removeRecord(draft.transactions, payment.transactionId); removeRecord(draft.billPayments, id);
    }));
  }
  function reverseContribution(id: string) {
    if (!window.confirm("Reverse this contribution?")) return;
    act(() => updateLocalData((draft) => {
      const item = draft.contributions.find((entry) => entry.id === id);
      const target = draft.goals.find((entry) => entry.id === item?.goalId);
      if (!item || !target || target.savedSen < item.amountSen) throw new Error("Contribution could not be reversed.");
      target.savedSen -= item.amountSen; removeRecord(draft.contributions, id);
    }));
  }
  const kind = ({ Accounts: "account", Transactions: "transaction", Bills: "bill", Loans: "loan", Savings: "goal", Assets: "asset", Reports: null } as const)[tab];
  const ledger: LedgerEntry[] = data.transactions.map((item) => ({
    id: item.id, kind: item.kind, amountSen: item.amountSen, date: item.date, category: item.category || (item.kind === "transfer" ? "Transfer" : "Uncategorized"),
    account: accountName(item.accountId), destination: item.toAccountId ? accountName(item.toAccountId) : "", memo: item.memo, linked: Boolean(item.linked),
  }));
  const transactionDetail = editor?.kind === "transaction" && editor.id !== "new" && transaction;
  return <>
    {transactionDetail && <TransactionDetailPage onBack={() => setEditor(null)}
      onDelete={transactionDetail.linked ? undefined : () => {
        updateLocalData((draft) => removeRecord(draft.transactions, transactionDetail.id)); setEditor(null);
      }}>
      {transactionDetail.linked ? <p>Linked payment. Manage it from Bills or Loans.</p> :
        <LocalEditor key={transactionDetail.id} title="Edit transaction" fields={editorFields()} initial={initial()} onSave={save} onCancel={() => setEditor(null)} />}
    </TransactionDetailPage>}
    <div className="finance-page" hidden={Boolean(transactionDetail)}>
    {tab !== "Transactions" && tab !== "Reports" && <LocalHeading eyebrow="A CLEAR VIEW OF YOUR MONEY" title="Finance" description="Track accounts, transactions and financial plans."
      action={kind && <Button onClick={() => open(kind)} variant="primary">＋ Add {kind}</Button>} />}
    {tab !== "Transactions" && tab !== "Reports" && <div id="net-worth"><NetWorthSummary worth={calculateNetWorth(data.accounts, data.transactions, data.assets, data.loans)} /></div>}
    <div className="finance-category-actions">{tabs.map((item) => <Button key={item} onClick={() => switchTab(item)} variant={tab === item ? "secondary" : "ghost"}>{item}</Button>)}</div>
    {editor && !transactionDetail && <LocalEditor key={`${editor.kind}-${editor.id}`} title={`${editor.id === "new" ? "Add" : ["billPayment", "repayment", "contribution"].includes(editor.kind) ? "Record" : "Edit"} ${editor.kind}`} fields={editorFields()} initial={initial()} onSave={save} onCancel={() => setEditor(null)} />}
    {tab === "Reports" && <FinancialReport transactions={ledger} repayments={data.repayments.map((item) => ({
      id: item.id, loanName: data.loans.find((loan) => loan.id === item.loanId)?.name ?? "Loan",
      date: item.date, amountSen: item.amountSen, principalSen: item.principalSen,
    }))} />}
    {tab !== "Transactions" && tab !== "Reports" && <h2>{tab}</h2>}
    {tab === "Transactions" && <TransactionLedger entries={ledger} canAdd={activeAccounts.length > 0} onAdd={(kind) => open("transaction", "new", kind)} onOpen={(entry) => open("transaction", entry.id)} />}
    {tab === "Accounts" && <MoneyAllocation scope="local" entries={ledger} />}
    {tab === "Transactions" && !activeAccounts.length && <p className="account-privacy-note">Add an active account in Accounts before recording a transaction.</p>}
    {tab === "Assets" && <p className="account-privacy-note">Enter your own valuations for assets not already tracked in Accounts.</p>}
    <div className="preview-cards">
      {tab === "Assets" && (data.assets.length ? data.assets.map((item) => <LocalRow key={item.id} title={item.name} detail={`${assetTypeLabels[item.type]} · ${money(item.valueSen)} · ${dateLabel(item.valuedOn)}${item.archived ? " · Archived" : ""}`}>
        <RecordActions onEdit={() => open("asset", item.id)} /><Button onClick={() => toggle("assets", item.id)} variant="ghost">{item.archived ? "Restore" : "Archive"}</Button>
      </LocalRow>) : <LocalEmpty>No manually valued assets yet.</LocalEmpty>)}
      {tab === "Accounts" && (data.accounts.length ? data.accounts.map((item) => <LocalRow key={item.id} title={item.name} detail={`${money(accountBalanceSen(item.id, item.type, item.openingBalanceSen, data.transactions))} · ${item.type}${item.archived ? " · Archived" : ""}`}>
        <RecordActions onEdit={() => open("account", item.id)} /><Button onClick={() => toggle("accounts", item.id)} variant="ghost">{item.archived ? "Restore" : "Archive"}</Button>
      </LocalRow>) : <LocalEmpty>Add an account to record transactions.</LocalEmpty>)}
      {tab === "Bills" && (data.bills.length ? data.bills.map((item) => {
        const payments = data.billPayments.filter((payment) => payment.billId === item.id);
        const next = firstUnpaidBillOccurrence(item.dueDate, item.frequency, new Set(payments.map((payment) => payment.dueDate)));
        return <Card className="finance-budget-row" key={item.id}><div className="finance-budget-row-heading"><div><strong>{item.name}</strong><span>{money(item.amountSen)} · {item.frequency} · {item.archived ? "Archived" : next ? `Due ${dateLabel(next.date)}` : "Paid"}</span></div><div className="finance-category-actions">
          {!item.archived && next && <Button disabled={!activeAccounts.length} onClick={() => open("billPayment", item.id)} variant="secondary">Pay</Button>}
          <RecordActions onEdit={() => open("bill", item.id)} /><Button onClick={() => toggle("bills", item.id)} variant="ghost">{item.archived ? "Restore" : "Archive"}</Button>
        </div></div>{payments.map((payment) => <div className="finance-budget-row-heading" key={payment.id}><span>Paid · {dateLabel(payment.dueDate)}</span><Button onClick={() => reverseBill(payment.id)} variant="ghost">Reverse</Button></div>)}</Card>;
      }) : <LocalEmpty>No bills yet.</LocalEmpty>)}
      {tab === "Loans" && (data.loans.length ? data.loans.map((item) => <Card className="finance-budget-row" key={item.id}><div className="finance-budget-row-heading"><div><strong>{item.name}</strong><span>{money(item.outstandingPrincipalSen)} outstanding · {item.archived ? "Archived" : `Due ${dateLabel(item.nextDueDate)}`}</span></div><div className="finance-category-actions">
        {!item.archived && item.outstandingPrincipalSen > 0 && <Button disabled={!activeAccounts.length} onClick={() => open("repayment", item.id)} variant="secondary">Repay</Button>}
        <RecordActions onEdit={() => open("loan", item.id)} /><Button onClick={() => toggle("loans", item.id)} variant="ghost">{item.archived ? "Restore" : "Archive"}</Button>
      </div></div>{data.repayments.filter((entry) => entry.loanId === item.id).map((entry) => <div className="finance-budget-row-heading" key={entry.id}><span>{dateLabel(entry.date)} · {money(entry.amountSen)} paid · {money(entry.principalSen)} principal</span>
        {item.lastRepaymentId === entry.id && <Button onClick={() => { if (window.confirm("Reverse this repayment and expense?")) act(() => updateLocalData((draft) => reverseLocalRepayment(draft, entry.id))); }} variant="ghost">Reverse</Button>}</div>)}</Card>) : <LocalEmpty>No loans yet.</LocalEmpty>)}
      {tab === "Savings" && (data.goals.length ? data.goals.map((item) => {
        const progress = savingsProgress(item.savedSen, item.targetSen);
        return <Card className="finance-budget-row" key={item.id}><div className="finance-budget-row-heading"><div><strong>{item.name}</strong><span>{money(item.savedSen)} of {money(item.targetSen)} · {money(progress.remainingSen)} left{item.archived ? " · Archived" : ""}</span></div><div className="finance-category-actions">
          {!item.archived && <Button onClick={() => open("contribution", item.id)} variant="secondary">Contribute</Button>}
          <RecordActions onEdit={() => open("goal", item.id)} /><Button onClick={() => toggle("goals", item.id)} variant="ghost">{item.archived ? "Restore" : "Archive"}</Button>
        </div></div><progress aria-label={item.name} max={item.targetSen} value={Math.min(item.savedSen, item.targetSen)} />
          {data.contributions.filter((entry) => entry.goalId === item.id).map((entry) => <div className="finance-budget-row-heading" key={entry.id}><span>{dateLabel(entry.date)} · {money(entry.amountSen)} · {entry.note}</span><Button onClick={() => reverseContribution(entry.id)} variant="ghost">Reverse</Button></div>)}</Card>;
      }) : <LocalEmpty>No savings goals yet.</LocalEmpty>)}
    </div>
  </div></>;
}
