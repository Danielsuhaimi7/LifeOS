import {
  collection, doc, onSnapshot, runTransaction, serverTimestamp, Timestamp, type Unsubscribe,
} from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { validBillDate } from "./billSchedule";
import { planLoanRepayment } from "./loanRepaymentModel";
import type { LifeLoan } from "./loanRepository";

export type LoanRepayment = {
  id: string;
  loanId: string;
  dueDate: string;
  paymentDate: string;
  amountSen: number;
  principalSen: number;
  interestSen: number;
  accountId: string;
  transactionId: string;
  previousRepaymentId: string | null;
  anchorDate: string;
  scheduleIndex: number;
  createdAt: Timestamp;
};

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToLoanRepayments(userId: string, onRepayments: (items: LoanRepayment[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "loanRepayments"), (snapshot) => {
    onRepayments(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as LoanRepayment));
  }, onError);
}

export async function recordLoanRepayment(userId: string, input: {
  loanId: string; dueDate: string; paymentDate: string; amountSen: number; principalSen: number; accountId: string;
}): Promise<void> {
  if (!validBillDate(input.paymentDate)) throw new Error("Choose a valid payment date.");
  const db = database();
  const root = doc(db, "users", userId);
  const loanRef = doc(root, "loans", input.loanId);
  const accountRef = doc(root, "accounts", input.accountId);
  const repaymentRef = doc(collection(root, "loanRepayments"));
  const transactionRef = doc(collection(root, "transactions"));
  await runTransaction(db, async (transaction) => {
    const [loanSnapshot, accountSnapshot] = await Promise.all([
      transaction.get(loanRef), transaction.get(accountRef),
    ]);
    if (!loanSnapshot.exists()) throw new Error("This loan no longer exists.");
    if (!accountSnapshot.exists() || accountSnapshot.data().archived) throw new Error("Choose an active payment account.");
    const loan = loanSnapshot.data() as LifeLoan;
    const plan = planLoanRepayment(loan, input);
    transaction.set(transactionRef, {
      kind: "expense", amountSen: input.amountSen,
      occurredAt: Timestamp.fromDate(new Date(`${input.paymentDate}T00:00:00+08:00`)),
      accountId: input.accountId, toAccountId: null, categoryId: null,
      memo: `Loan repayment · ${loan.name}`, loanRepaymentId: repaymentRef.id,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    transaction.set(repaymentRef, {
      loanId: input.loanId, dueDate: input.dueDate, paymentDate: input.paymentDate,
      amountSen: input.amountSen, principalSen: input.principalSen, interestSen: plan.interestSen,
      accountId: input.accountId, transactionId: transactionRef.id,
      previousRepaymentId: loan.lastRepaymentId ?? null, anchorDate: plan.anchorDate,
      scheduleIndex: plan.index, createdAt: serverTimestamp(),
    });
    transaction.update(loanRef, {
      outstandingPrincipalSen: plan.outstandingPrincipalSen, nextDueDate: plan.nextDueDate,
      scheduleAnchorDate: plan.anchorDate, scheduleIndex: plan.nextIndex,
      hasRepayments: true, lastRepaymentId: repaymentRef.id, updatedAt: serverTimestamp(),
    });
  });
}

export async function reverseLoanRepayment(userId: string, repaymentId: string): Promise<void> {
  const db = database();
  const root = doc(db, "users", userId);
  const repaymentRef = doc(root, "loanRepayments", repaymentId);
  await runTransaction(db, async (transaction) => {
    const repaymentSnapshot = await transaction.get(repaymentRef);
    if (!repaymentSnapshot.exists()) throw new Error("This repayment no longer exists.");
    const repayment = repaymentSnapshot.data() as LoanRepayment;
    const loanRef = doc(root, "loans", repayment.loanId);
    const transactionRef = doc(root, "transactions", repayment.transactionId);
    const [loanSnapshot, expenseSnapshot] = await Promise.all([
      transaction.get(loanRef), transaction.get(transactionRef),
    ]);
    if (!loanSnapshot.exists() || !expenseSnapshot.exists()) throw new Error("The linked loan or expense is unavailable.");
    const loan = loanSnapshot.data() as LifeLoan;
    if (loan.lastRepaymentId !== repaymentId) throw new Error("Reverse newer repayments first.");
    if (expenseSnapshot.data().loanRepaymentId !== repaymentId) throw new Error("The linked expense does not match this repayment.");
    const restoredPrincipal = loan.outstandingPrincipalSen + repayment.principalSen;
    if (restoredPrincipal > loan.originalPrincipalSen) throw new Error("The restored principal would exceed the original principal.");
    transaction.update(loanRef, {
      outstandingPrincipalSen: restoredPrincipal, nextDueDate: repayment.dueDate,
      scheduleAnchorDate: repayment.previousRepaymentId ? repayment.anchorDate : null,
      scheduleIndex: repayment.previousRepaymentId ? repayment.scheduleIndex : 0,
      hasRepayments: !!repayment.previousRepaymentId, lastRepaymentId: repayment.previousRepaymentId,
      updatedAt: serverTimestamp(),
    });
    transaction.delete(transactionRef);
    transaction.delete(repaymentRef);
  });
}
