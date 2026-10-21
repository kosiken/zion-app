import type { UserCredential } from "@react-native-firebase/auth";
import type { AuthUser } from "../types";

export const authSupported = false;

export function observeAuthState(callback: (user: AuthUser | null) => void): () => void {
  callback(null);
  return () => {};
}

function unavailable(): never {
  throw new Error("Firebase sign-in is available in the iOS and Android development builds.");
}

export const signUp: (email: string, password: string) => Promise<UserCredential> = unavailable;
export const logIn: (email: string, password: string) => Promise<UserCredential> = unavailable;
export const resetPassword: (email: string) => Promise<void> = unavailable;
export const logOut: () => Promise<void> = unavailable;
export const setDisplayName: (user: AuthUser, name: string) => Promise<void> = unavailable;
