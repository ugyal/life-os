import {
  collection, doc, addDoc, setDoc, deleteDoc,
  query, where, orderBy, getDocs, onSnapshot,
  Timestamp, DocumentData, QueryConstraint
} from "firebase/firestore";
import { db } from "./firebase";

export function userCollection(uid: string, collectionName: string) {
  return collection(db, "users", uid, collectionName);
}

export function userDoc(uid: string, collectionName: string, docId: string) {
  return doc(db, "users", uid, collectionName, docId);
}

export async function addDocument(uid: string, collectionName: string, data: DocumentData) {
  const ref = userCollection(uid, collectionName);
  return addDoc(ref, { ...data, createdAt: Timestamp.now() });
}

export async function setDocument(uid: string, collectionName: string, docId: string, data: DocumentData) {
  const ref = userDoc(uid, collectionName, docId);
  return setDoc(ref, { ...data, createdAt: Timestamp.now() }, { merge: true });
}

export async function removeDocument(uid: string, collectionName: string, docId: string) {
  return deleteDoc(userDoc(uid, collectionName, docId));
}

export async function getByDate(uid: string, collectionName: string, dateField: string, date: string) {
  const q = query(userCollection(uid, collectionName), where(dateField, "==", date));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

export function subscribeToCollection(
  uid: string,
  collectionName: string,
  callback: (docs: Array<{ id: string } & DocumentData>) => void,
  ...queryConstraints: QueryConstraint[]
) {
  const q = query(userCollection(uid, collectionName), ...queryConstraints);
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

export { query, where, orderBy, Timestamp, getDocs, onSnapshot };
