// Firebase access layer (React Native Firebase, modular API).
//
// RNFirebase reads native config from google-services.json / GoogleService-Info.plist
// at build time — there is NO JS apiKey to paste and NO credential in this repo.
// When those files are absent, the native module is not linked, so we expose
// `isFirebaseConfigured()` and guard every call site to fail gracefully instead
// of crashing. See FIREBASE-SETUP.md.
import Constants from "expo-constants";
import type * as AuthModuleNs from "@react-native-firebase/auth";
import type * as FirestoreModuleNs from "@react-native-firebase/firestore";

/** The modular `@react-native-firebase/auth` namespace (getAuth, signIn…, etc). */
export type AuthModule = typeof AuthModuleNs;
/** The modular `@react-native-firebase/firestore` namespace (doc, setDoc, query, etc). */
export type FirestoreModule = typeof FirestoreModuleNs;
export type FirebaseAuth = ReturnType<AuthModule["getAuth"]>;
export type FirebaseUser = AuthModuleNs.User;
export type Firestore = ReturnType<FirestoreModule["getFirestore"]>;
export interface FirebasePlatforms {
  ios: boolean;
  android: boolean;
}

// Whether the current build was produced with at least one platform's Firebase
// credential file present (surfaced from app.config.js → extra.firebaseConfigured).
export function isFirebaseConfigured(): boolean {
  try {
    return !!Constants.expoConfig?.extra?.firebaseConfigured;
  } catch {
    return false;
  }
}

export function firebasePlatforms(): FirebasePlatforms {
  try {
    return (
      (Constants.expoConfig?.extra?.firebasePlatforms as FirebasePlatforms | undefined) || { ios: false, android: false }
    );
  } catch {
    return { ios: false, android: false };
  }
}

// Lazily require the native modules. Requiring them in a build that has no
// native Firebase (e.g. web, or a dev client built before the files were added)
// would throw at import time, so we defer and catch.
let _authMod: AuthModule | null = null;
let _firestoreMod: FirestoreModule | null = null;

export function getAuthModule(): AuthModule | null {
  if (!isFirebaseConfigured()) return null;
  if (_authMod) return _authMod;
  try {
    // modular entrypoint
    _authMod = require("@react-native-firebase/auth") as AuthModule;
    return _authMod;
  } catch {
    return null;
  }
}

export function getFirestoreModule(): FirestoreModule | null {
  if (!isFirebaseConfigured()) return null;
  if (_firestoreMod) return _firestoreMod;
  try {
    _firestoreMod = require("@react-native-firebase/firestore") as FirestoreModule;
    return _firestoreMod;
  } catch {
    return null;
  }
}

// Convenience: the auth() and firestore() instances via the modular getters,
// or null when Firebase is not configured in this build.
export function authInstance(): FirebaseAuth | null {
  const mod = getAuthModule();
  if (!mod || typeof mod.getAuth !== "function") return null;
  try {
    return mod.getAuth();
  } catch {
    return null;
  }
}

export function firestoreInstance(): Firestore | null {
  const mod = getFirestoreModule();
  if (!mod || typeof mod.getFirestore !== "function") return null;
  try {
    return mod.getFirestore();
  } catch {
    return null;
  }
}
