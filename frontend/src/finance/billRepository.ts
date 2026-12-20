import { collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, type Timestamp, type Unsubscribe } from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import type { BillFrequency } from "./billSchedule";

export type { BillFrequency } from "./billSchedule";
export type BillInput = {
  name: string;
  amountSen: number;
  dueDate: string;
  frequency: BillFrequency;
  categoryId: string | null;
  notes: string | null;
  archived: boolean;
};
export type LifeBill = BillInput & {
  id: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToBills(userId: string, onBills: (bills: LifeBill[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "bills"), (snapshot) => {
    onBills(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as LifeBill));
  }, onError);
}

export async function saveBill(userId: string, input: BillInput, id?: string): Promise<void> {
  const bills = collection(database(), "users", userId, "bills");
  if (id) {
    await updateDoc(doc(bills, id), { ...input, updatedAt: serverTimestamp() });
  } else {
    await setDoc(doc(bills), { ...input, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
}

export async function setBillArchived(userId: string, id: string, archived: boolean): Promise<void> {
  await updateDoc(doc(database(), "users", userId, "bills", id), { archived, updatedAt: serverTimestamp() });
}

export { billToday, nextBillDate, validBillDate } from "./billSchedule";
