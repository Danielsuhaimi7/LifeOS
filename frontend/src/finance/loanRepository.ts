import { collection, doc, onSnapshot, runTransaction, serverTimestamp, updateDoc, type Timestamp, type Unsubscribe } from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { validateLoan, type LoanInput } from "./loanModel";

export type LifeLoan = LoanInput & {
  id: string;
  hasRepayments?: boolean;
  lastRepaymentId?: string | null;
  scheduleAnchorDate?: string | null;
  scheduleIndex?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToLoans(userId: string, onLoans: (loans: LifeLoan[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "loans"), (snapshot) => {
    onLoans(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as LifeLoan));
  }, onError);
}

export async function saveLoan(userId: string, input: LoanInput, id?: string): Promise<void> {
  const error = validateLoan(input);
  if (error) throw new Error(error);
  const db = database();
  const root = doc(db, "users", userId);
  const ref = id ? doc(root, "loans", id) : doc(collection(root, "loans"));
  const values = { ...input, name: input.name.trim(), lender: input.lender?.trim() || null };
  await runTransaction(db, async (transaction) => {
    const existing = id ? await transaction.get(ref) : null;
    if (existing && !existing.exists()) throw new Error("This loan no longer exists.");
    const loan = existing?.data() as LifeLoan | undefined;
    if (loan?.hasRepayments && (
      loan.originalPrincipalSen !== input.originalPrincipalSen ||
      loan.outstandingPrincipalSen !== input.outstandingPrincipalSen ||
      loan.frequency !== input.frequency || loan.nextDueDate !== input.nextDueDate
    )) throw new Error("Reverse recorded repayments before changing the principal or schedule.");
    const account = input.paymentAccountId ? await transaction.get(doc(root, "accounts", input.paymentAccountId)) : null;
    if (account && (!account.exists() || (account.data().archived && existing?.data()?.paymentAccountId !== input.paymentAccountId))) {
      throw new Error("Choose an active payment account.");
    }
    if (id) transaction.update(ref, { ...values, updatedAt: serverTimestamp() });
    else transaction.set(ref, { ...values, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
}

export async function setLoanArchived(userId: string, id: string, archived: boolean): Promise<void> {
  await updateDoc(doc(database(), "users", userId, "loans", id), { archived, updatedAt: serverTimestamp() });
}
