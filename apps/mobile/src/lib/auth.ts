// Authentication actions (React Native Firebase, modular Auth API).
//
// RNFirebase persists the signed-in session natively, so onAuthStateChanged
// restores it on launch — we do not (and must not) store passwords anywhere.
import { getAuthModule, authInstance, isFirebaseConfigured, getFirestoreModule, firestoreInstance } from "./firebase";
import type { FirebaseUser } from "./firebase";
import type { DocumentReference } from "@react-native-firebase/firestore";

export type { FirebaseUser };
export interface SignUpInput {
  email: string;
  password: string;
  name?: string;
}
export interface SignInInput {
  email: string;
  password: string;
}

// Map raw Firebase error codes to friendly, human messages.
export function friendlyAuthError(err: unknown): string {
  const e = (err && typeof err === "object" ? err : {}) as { code?: string; message?: string };
  const code = e.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/email-already-in-use":
      return "An account already exists with that email. Try signing in.";
    case "auth/weak-password":
      return "Please choose a password of at least 6 characters.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email or password is incorrect.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/requires-recent-login":
      return "For your safety, please sign out and back in, then try again.";
    case "auth/missing-password":
      return "Please enter your password.";
    default:
      return e.message || "Something went wrong. Please try again.";
  }
}

// Subscribe to auth state. Returns an unsubscribe fn (no-op if unconfigured).
export function observeAuth(cb: (user: FirebaseUser | null) => void): () => void {
  const mod = getAuthModule();
  const auth = authInstance();
  if (!mod || !auth) {
    // Not configured: report "signed out" once so the app can route to auth
    // (or, as we do, to a "Firebase not set up" notice). No listener to clean.
    cb(null);
    return () => {};
  }
  return mod.onAuthStateChanged(auth, cb);
}

export function currentUser(): FirebaseUser | null {
  const auth = authInstance();
  return auth?.currentUser || null;
}

// Create an account, set the display name, and return the user credential.
export async function signUp({ email, password, name }: SignUpInput): Promise<FirebaseUser> {
  const mod = getAuthModule();
  const auth = authInstance();
  if (!mod || !auth) throw new Error("Firebase is not configured in this build.");
  const cred = await mod.createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const display = (name || "").trim();
  if (display && cred.user) {
    try {
      await mod.updateProfile(cred.user, { displayName: display });
    } catch {
      /* non-fatal — profile doc still carries the name */
    }
  }
  return cred.user;
}

export async function signIn({ email, password }: SignInInput): Promise<FirebaseUser> {
  const mod = getAuthModule();
  const auth = authInstance();
  if (!mod || !auth) throw new Error("Firebase is not configured in this build.");
  const cred = await mod.signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function resetPassword(email: string): Promise<void> {
  const mod = getAuthModule();
  const auth = authInstance();
  if (!mod || !auth) throw new Error("Firebase is not configured in this build.");
  await mod.sendPasswordResetEmail(auth, email.trim());
}

export async function signOut(): Promise<void> {
  const mod = getAuthModule();
  const auth = authInstance();
  if (!mod || !auth) return;
  await mod.signOut(auth);
}

export { isFirebaseConfigured };

// Permanently delete the member's account and everything stored for them
// (required by the App Store and Google Play for apps with sign-up).
// Firebase asks for the password again before deleting, as a safety check.
export async function deleteAccount(password: string): Promise<void> {
  const mod = getAuthModule();
  const auth = authInstance();
  const user = auth?.currentUser;
  if (!mod || !user) throw new Error("You're not signed in.");

  const cred = mod.EmailAuthProvider.credential(user.email as string, password);
  await mod.reauthenticateWithCredential(user, cred);

  // Remove their data first (rules only allow it while still signed in).
  const fsMod = getFirestoreModule();
  const db = firestoreInstance();
  if (fsMod && db) {
    const uid = user.uid;
    const tryDel = (ref: DocumentReference) => fsMod.deleteDoc(ref).catch(() => {});
    try {
      const journal = await fsMod.getDocs(fsMod.collection(db, "users", uid, "journal"));
      await Promise.all(journal.docs.map((d) => tryDel(d.ref)));
    } catch { /* none */ }
    try {
      const acts = await fsMod.getDocs(fsMod.query(fsMod.collection(db, "activity"), fsMod.where("uid", "==", uid)));
      await Promise.all(acts.docs.map((d) => tryDel(d.ref)));
    } catch { /* none */ }
    await tryDel(fsMod.doc(db, "users", uid, "bible", "state"));
    await tryDel(fsMod.doc(db, "leaderboard", uid));
    await tryDel(fsMod.doc(db, "users", uid));
  }

  await mod.deleteUser(user);
  // Clear everything kept on this phone.
  const AsyncStorage = (require("@react-native-async-storage/async-storage") as typeof import("@react-native-async-storage/async-storage")).default;
  await AsyncStorage.clear().catch(() => {});
}
