"use client";
// Browser Firebase SDK. Content pages read and write Firestore directly, exactly like the
// original Zion Admin; firestore.rules only allow it for emails listed in `admins`.
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";
import type { AppSettings, CollectionName, Collections } from "@zion/models";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const clientConfigured = Object.values(config).every(Boolean);

let app: FirebaseApp | null = null;
function firebaseApp(): FirebaseApp {
  app ??= getApps()[0] ?? initializeApp(config);
  return app;
}
export const auth = (): Auth => getAuth(firebaseApp());
export const db = (): Firestore => getFirestore(firebaseApp());

export const emailKey = (email: string | null | undefined) => String(email ?? "").trim().toLowerCase();

// ── Auth ────────────────────────────────────────────────────────────────────
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth(), email.trim(), password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth(), email.trim());
export const watchAuth = (cb: (user: User | null) => void) => onAuthStateChanged(auth(), cb);
export const currentEmail = () => auth().currentUser?.email ?? "";

/** Signs out of both the browser SDK and the server session cookie. */
export async function logOut(): Promise<void> {
  await fetch("/api/session", { method: "DELETE" }).catch(() => null);
  await signOut(auth()).catch(() => null);
  window.location.assign("/login");
}

/** Creates the server session cookie from the signed-in browser user. */
export async function createSession(user: User): Promise<{ ok: true } | { ok: false; error: string }> {
  const idToken = await user.getIdToken(true);
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (res.ok) return { ok: true };
  const body = (await res.json().catch(() => ({}))) as { error?: unknown };
  return { ok: false, error: typeof body.error === "string" ? body.error : "Sign-in failed." };
}

// ── Generic content helpers ────────────────────────────────────────────────
/** A stored document plus its id. Admin stamps are optional on reads (older docs may lack them). */
export type WithId<T> = T & { id: string };

export async function list<K extends CollectionName>(col: K): Promise<WithId<Collections[K]>[]> {
  const snap = await getDocs(collection(db(), col));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Collections[K]) }));
}

export async function getOne<K extends CollectionName>(col: K, id: string): Promise<WithId<Collections[K]> | null> {
  const snap = await getDoc(doc(db(), col, id));
  return snap.exists() ? { id: snap.id, ...(snap.data() as Collections[K]) } : null;
}

/** Save an item. With an id it overwrites that document; without, it creates one. Stamps updatedAt/updatedBy (and createdAt on create). */
export async function save(col: CollectionName, id: string | null | undefined, data: DocumentData): Promise<string> {
  const clean: DocumentData = { ...data };
  delete clean.id;
  clean.updatedAt = serverTimestamp();
  clean.updatedBy = currentEmail();
  if (id) {
    await setDoc(doc(db(), col, id), clean);
    return id;
  }
  clean.createdAt = serverTimestamp();
  const ref = await addDoc(collection(db(), col), clean);
  return ref.id;
}

export const remove = (col: CollectionName, id: string) => deleteDoc(doc(db(), col, id));

export async function saveMany(col: CollectionName, items: DocumentData[]): Promise<void> {
  const batch = writeBatch(db());
  for (const it of items) {
    const ref = doc(collection(db(), col));
    batch.set(ref, { ...it, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), updatedBy: currentEmail() });
  }
  await batch.commit();
}

export async function getSettings(): Promise<AppSettings> {
  return (await getOne("settings", "app")) ?? {};
}

export async function saveSettings(data: Partial<AppSettings> & { id?: string }): Promise<void> {
  const clean: DocumentData = { ...data };
  delete clean.id;
  clean.updatedAt = serverTimestamp();
  clean.updatedBy = currentEmail();
  await setDoc(doc(db(), "settings", "app"), clean, { merge: true });
}
