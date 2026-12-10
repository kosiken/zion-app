// Firebase access layer for WEB (Metro picks this over firebase.ts when bundling for web).
//
// Native builds use React Native Firebase, which reads google-services.json /
// GoogleService-Info.plist. Those don't exist on web, so here we use the Firebase
// JS SDK with the web-app config from EXPO_PUBLIC_FIREBASE_*. RNFirebase's modular
// API mirrors the JS SDK (getAuth, signInWithEmailAndPassword, doc, setDoc, query…),
// so the rest of src/lib calls the same functions on either platform.
import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import type { AuthModule, FirebaseAuth, FirebasePlatforms, Firestore, FirestoreModule } from "./firebase";

export type { AuthModule, FirebaseAuth, FirebasePlatforms, FirebaseUser, Firestore, FirestoreModule } from "./firebase";

// Must be read as literal `process.env.EXPO_PUBLIC_*` so Expo inlines them at build time.
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  // Store-screenshot builds run without Firebase (see screenshots.ts).
  if (process.env.EXPO_PUBLIC_ZION_SCREENSHOTS === "1") return false;
  return Object.values(config).every(Boolean);
}

export function firebasePlatforms(): FirebasePlatforms {
  return { ios: false, android: false };
}

let _app: FirebaseApp | null = null;
function app(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  _app ??= getApps()[0] ?? initializeApp(config);
  return _app;
}

// The JS SDK modules are structurally what callers use from the RNFirebase modules;
// their TypeScript declarations differ in detail, hence the casts.
let _authMod: AuthModule | null = null;
let _firestoreMod: FirestoreModule | null = null;

export function getAuthModule(): AuthModule | null {
  if (!app()) return null;
  _authMod ??= require("firebase/auth") as unknown as AuthModule;
  return _authMod;
}

export function getFirestoreModule(): FirestoreModule | null {
  if (!app()) return null;
  _firestoreMod ??= require("firebase/firestore") as unknown as FirestoreModule;
  return _firestoreMod;
}

export function authInstance(): FirebaseAuth | null {
  const mod = getAuthModule();
  if (!mod) return null;
  try {
    return mod.getAuth();
  } catch {
    return null;
  }
}

export function firestoreInstance(): Firestore | null {
  const mod = getFirestoreModule();
  if (!mod) return null;
  try {
    return mod.getFirestore();
  } catch {
    return null;
  }
}
