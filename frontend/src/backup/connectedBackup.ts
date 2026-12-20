import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { firestoreDb } from "../auth/FirebaseAuthProvider";
import { connectedCollections, validateConnectedData, type ConnectedData } from "./backupModel";

function database() {
  if (!firestoreDb) throw new Error("Firebase is not configured for this app.");
  return firestoreDb;
}
function encode(value: unknown): unknown {
  if (value instanceof Timestamp) return { $timestamp: [value.seconds, value.nanoseconds] };
  if (Array.isArray(value)) return value.map(encode);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)]));
  return value;
}
function decode(value: unknown): unknown {
  if (value && typeof value === "object" && "$timestamp" in value) {
    const [seconds, nanos] = (value as { $timestamp: [number, number] }).$timestamp;
    return new Timestamp(seconds, nanos);
  }
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
  return value;
}
export async function exportConnected(userId: string): Promise<ConnectedData> {
  const db = database();
  const groups = await Promise.all(connectedCollections.map(async (name) => {
    const snapshot = await getDocsFromServer(collection(db, "users", userId, name));
    return [name, snapshot.docs.map((item) => ({ id: item.id, data: encode(item.data()) as Record<string, unknown> }))] as const;
  }));
  return Object.fromEntries(groups) as ConnectedData;
}
function comparable(value: Record<string, unknown>) {
  return JSON.stringify(Object.fromEntries(Object.entries(value).filter(([key]) => key !== "createdAt" && key !== "updatedAt").sort(([a], [b]) => a.localeCompare(b))));
}
export async function mergeConnected(userId: string, incoming: ConnectedData) {
  if (!validateConnectedData(incoming)) throw new Error("The backup has invalid or missing records.");
  const db = database();
  const profile = await getDocFromServer(doc(db, "users", userId));
  if (!profile.exists()) throw new Error("Open Tasks once to initialize your workspace before restoring.");
  const current = await exportConnected(userId);
  const additions: { collection: typeof connectedCollections[number]; id: string; data: Record<string, unknown> }[] = [];
  for (const name of connectedCollections) {
    const existing = new Map(current[name].map((item) => [item.id, item]));
    for (const item of incoming[name]) {
      const match = existing.get(item.id);
      if (match && comparable(match.data) !== comparable(item.data)) throw new Error("A record with the same ID has different contents. No records were restored.");
      if (!match) additions.push({ collection: name, ...item });
    }
  }
  if (additions.length > 400) throw new Error("This connected restore exceeds the 400-record batch limit. No records were restored.");
  if (!additions.length) return 0;
  await runTransaction(db, async (transaction) => {
    const refs = additions.map((item) => doc(db, "users", userId, item.collection, item.id));
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)));
    if (snapshots.some((snapshot) => snapshot.exists())) throw new Error("The workspace changed during restore. No records were restored.");
    additions.forEach((item, index) => {
      const data = decode(item.data) as Record<string, unknown>;
      if ("createdAt" in data) data.createdAt = serverTimestamp();
      if ("updatedAt" in data) data.updatedAt = serverTimestamp();
      transaction.set(refs[index], data);
    });
  });
  return additions.length;
}
