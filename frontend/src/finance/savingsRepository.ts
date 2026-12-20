import { collection, doc, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc, type Timestamp, type Unsubscribe } from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { validBillDate } from "./billSchedule";
import { validateSavingsGoal, type SavingsGoalInput } from "./savingsModel";

export type SavingsGoal = SavingsGoalInput & { id: string; savedSen: number; createdAt: Timestamp; updatedAt: Timestamp };
export type SavingsContribution = { id: string; goalId: string; amountSen: number; date: string; note: string | null; createdAt: Timestamp };

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToSavings(userId: string, onGoals: (items: SavingsGoal[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "savingsGoals"), (snapshot) => {
    onGoals(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as SavingsGoal));
  }, onError);
}

export function subscribeToContributions(userId: string, onContributions: (items: SavingsContribution[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "savingsContributions"), (snapshot) => {
    onContributions(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as SavingsContribution));
  }, onError);
}

export async function saveSavingsGoal(userId: string, input: SavingsGoalInput, id?: string): Promise<void> {
  const error = validateSavingsGoal(input);
  if (error) throw new Error(error);
  const db = database();
  const goals = collection(db, "users", userId, "savingsGoals");
  const values = { name: input.name.trim(), targetSen: input.targetSen, targetDate: input.targetDate };
  if (id) await updateDoc(doc(goals, id), { ...values, updatedAt: serverTimestamp() });
  else await setDoc(doc(goals), { ...values, savedSen: 0, archived: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

export async function setSavingsArchived(userId: string, id: string, archived: boolean): Promise<void> {
  await updateDoc(doc(database(), "users", userId, "savingsGoals", id), { archived, updatedAt: serverTimestamp() });
}

export async function addSavingsContribution(userId: string, input: { goalId: string; amountSen: number; date: string; note: string | null }): Promise<void> {
  if (!Number.isSafeInteger(input.amountSen) || input.amountSen <= 0 || input.amountSen > 9999999999 || !validBillDate(input.date) || (input.note?.trim().length ?? 0) > 500) {
    throw new Error("Enter a valid contribution amount, date, and note.");
  }
  const db = database();
  const root = doc(db, "users", userId);
  const goalRef = doc(root, "savingsGoals", input.goalId);
  const contributionRef = doc(collection(root, "savingsContributions"));
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(goalRef);
    if (!snapshot.exists()) throw new Error("This savings goal no longer exists.");
    const goal = snapshot.data() as SavingsGoal;
    if (goal.archived) throw new Error("Restore the goal before adding a contribution.");
    const savedSen = goal.savedSen + input.amountSen;
    if (!Number.isSafeInteger(savedSen) || savedSen > 9999999999) throw new Error("The savings balance exceeds the supported amount.");
    transaction.set(contributionRef, {
      goalId: input.goalId, amountSen: input.amountSen, date: input.date, note: input.note?.trim() || null, createdAt: serverTimestamp(),
    });
    transaction.update(goalRef, { savedSen, updatedAt: serverTimestamp() });
  });
}

export async function reverseSavingsContribution(userId: string, id: string): Promise<void> {
  const db = database();
  const root = doc(db, "users", userId);
  const contributionRef = doc(root, "savingsContributions", id);
  await runTransaction(db, async (transaction) => {
    const contributionSnapshot = await transaction.get(contributionRef);
    if (!contributionSnapshot.exists()) throw new Error("This contribution no longer exists.");
    const contribution = contributionSnapshot.data() as SavingsContribution;
    const goalRef = doc(root, "savingsGoals", contribution.goalId);
    const goalSnapshot = await transaction.get(goalRef);
    if (!goalSnapshot.exists()) throw new Error("This savings goal no longer exists.");
    const savedSen = (goalSnapshot.data().savedSen as number) - contribution.amountSen;
    if (!Number.isSafeInteger(savedSen) || savedSen < 0) throw new Error("The savings balance could not be restored.");
    transaction.update(goalRef, { savedSen, updatedAt: serverTimestamp() });
    transaction.delete(contributionRef);
  });
}
