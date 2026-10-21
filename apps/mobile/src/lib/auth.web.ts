// Web (Firebase JS SDK) twin of auth.native.ts. Without web config, sign-in is unavailable.
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User,
  type UserCredential,
} from "firebase/auth";
import { auth, firebaseConfigured } from "./firebase.web";
import type { AuthUser } from "../types";

export const authSupported = firebaseConfigured;

function requireAuth(): Auth {
  if (!auth) throw new Error("Firebase web config missing — set EXPO_PUBLIC_FIREBASE_* in apps/mobile/.env.local.");
  return auth;
}

// AuthUser is typed from @react-native-firebase; on web the session holds JS SDK users.
export function observeAuthState(callback: (user: AuthUser | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => callback(user as unknown as AuthUser | null));
}

export function signUp(email: string, password: string): Promise<UserCredential> {
  return createUserWithEmailAndPassword(requireAuth(), email, password);
}

export function logIn(email: string, password: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(requireAuth(), email, password);
}

export function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(requireAuth(), email);
}

export function logOut(): Promise<void> {
  return signOut(requireAuth());
}

export function setDisplayName(user: AuthUser, name: string): Promise<void> {
  return updateProfile(user as unknown as User, { displayName: name });
}
