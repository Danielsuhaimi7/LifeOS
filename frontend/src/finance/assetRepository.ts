import { collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc, type Timestamp, type Unsubscribe } from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { validateAsset, type AssetInput } from "./assetModel";

export type LifeAsset = AssetInput & { id: string; createdAt: Timestamp; updatedAt: Timestamp };

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}

export function subscribeToAssets(userId: string, onAssets: (items: LifeAsset[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(database(), "users", userId, "assets"), (snapshot) => {
    onAssets(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as LifeAsset));
  }, onError);
}

export async function saveAsset(userId: string, input: AssetInput, id?: string): Promise<void> {
  const error = validateAsset(input);
  if (error) throw new Error(error);
  const assets = collection(database(), "users", userId, "assets");
  const values = { name: input.name.trim(), type: input.type, valueSen: input.valueSen, valuedOn: input.valuedOn, note: input.note?.trim() || null };
  if (id) await updateDoc(doc(assets, id), { ...values, updatedAt: serverTimestamp() });
  else await setDoc(doc(assets), { ...values, archived: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}

export async function setAssetArchived(userId: string, id: string, archived: boolean): Promise<void> {
  await updateDoc(doc(database(), "users", userId, "assets", id), { archived, updatedAt: serverTimestamp() });
}
