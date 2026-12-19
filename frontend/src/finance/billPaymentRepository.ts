import {
  collection, doc, onSnapshot, runTransaction, serverTimestamp, Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { billOccurrenceDate, validBillDate } from "./billSchedule";
import type { LifeBill } from "./billRepository";

export type BillPayment = {
  id: string;
  billId: string;
  dueDate: string;
  paymentDate: string;
  amountSen: number;
  accountId: string;
  transactionId: string;
  createdAt: Timestamp;
};

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToBillPayments(userId: string, onPayments: (items: BillPayment[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "billPayments"), (snapshot) => {
    onPayments(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as BillPayment));
  }, onError);
}

export async function recordBillPayment(userId: string, input: {
  billId: string; occurrenceIndex: number; dueDate: string; paymentDate: string;
  amountSen: number; accountId: string; categoryId: string | null;
}): Promise<void> {
  if (!validBillDate(input.dueDate) || !validBillDate(input.paymentDate)) throw new Error("Choose valid payment dates.");
  if (!Number.isSafeInteger(input.amountSen) || input.amountSen <= 0 || input.amountSen > 9999999999) throw new Error("Enter a valid payment amount.");
  const db = database();
  const root = doc(db, "users", userId);
  const billRef = doc(root, "bills", input.billId);
  const paymentRef = doc(root, "billPayments", `${input.billId}_${input.dueDate}`);
  const accountRef = doc(root, "accounts", input.accountId);
  const categoryRef = input.categoryId ? doc(root, "categories", input.categoryId) : null;
  const transactionRef = doc(collection(root, "transactions"));
  await runTransaction(db, async (transaction) => {
    const [billSnapshot, paymentSnapshot, accountSnapshot, categorySnapshot] = await Promise.all([
      transaction.get(billRef), transaction.get(paymentRef), transaction.get(accountRef),
      categoryRef ? transaction.get(categoryRef) : Promise.resolve(null),
    ]);
    if (!billSnapshot.exists() || billSnapshot.data().archived) throw new Error("This bill is unavailable.");
    const bill = billSnapshot.data() as LifeBill;
    if (billOccurrenceDate(bill.dueDate, bill.frequency, input.occurrenceIndex) !== input.dueDate) throw new Error("The bill schedule has changed. Reopen the payment form.");
    if (paymentSnapshot.exists()) throw new Error("This bill occurrence has already been paid.");
    if (!accountSnapshot.exists() || accountSnapshot.data().archived) throw new Error("Choose an active account.");
    if (categorySnapshot && (!categorySnapshot.exists() || categorySnapshot.data().archived || categorySnapshot.data().kind !== "expense")) throw new Error("Choose an active expense category.");
    transaction.set(transactionRef, {
      kind: "expense", amountSen: input.amountSen,
      occurredAt: Timestamp.fromDate(new Date(`${input.paymentDate}T00:00:00+08:00`)),
      accountId: input.accountId, toAccountId: null, categoryId: input.categoryId,
      memo: bill.name, billPaymentId: paymentRef.id,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    transaction.set(paymentRef, {
      billId: input.billId, dueDate: input.dueDate, paymentDate: input.paymentDate,
      amountSen: input.amountSen, accountId: input.accountId, transactionId: transactionRef.id,
      createdAt: serverTimestamp(),
    });
    transaction.update(billRef, { hasPayments: true, updatedAt: serverTimestamp() });
  });
}

export async function reverseBillPayment(userId: string, paymentId: string): Promise<void> {
  const db = database();
  const root = doc(db, "users", userId);
  const paymentRef = doc(root, "billPayments", paymentId);
  await runTransaction(db, async (transaction) => {
    const paymentSnapshot = await transaction.get(paymentRef);
    if (!paymentSnapshot.exists()) throw new Error("This payment no longer exists.");
    const payment = paymentSnapshot.data() as BillPayment;
    const transactionRef = doc(root, "transactions", payment.transactionId);
    const transactionSnapshot = await transaction.get(transactionRef);
    if (!transactionSnapshot.exists() || transactionSnapshot.data().billPaymentId !== paymentId) {
      throw new Error("The linked transaction is unavailable. The payment was not reversed.");
    }
    transaction.delete(transactionRef);
    transaction.delete(paymentRef);
  });
}
