// Web-only Firebase JS SDK setup. iOS/Android use @react-native-firebase (native config files).
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const firebaseConfigured = Object.values(config).every((value) => value.length > 0);

const app: FirebaseApp | null = firebaseConfigured ? (getApps().length ? getApp() : initializeApp(config)) : null;

// getAuth uses browser (IndexedDB) persistence by default.
export const auth: Auth | null = app ? getAuth(app) : null;
export const db: Firestore | null = app ? getFirestore(app) : null;
