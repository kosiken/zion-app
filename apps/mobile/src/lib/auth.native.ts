import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "@react-native-firebase/auth";
import type { UserCredential } from "@react-native-firebase/auth";
import type { AuthUser } from "../types";

export const authSupported = true;

export function observeAuthState(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(getAuth(), callback);
}

export function signUp(email: string, password: string): Promise<UserCredential> {
  return createUserWithEmailAndPassword(getAuth(), email, password);
}

export function logIn(email: string, password: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(getAuth(), email, password);
}

export function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(getAuth(), email);
}

export function logOut(): Promise<void> {
  return signOut(getAuth());
}

export function setDisplayName(user: AuthUser, name: string): Promise<void> {
  return updateProfile(user, { displayName: name });
}
