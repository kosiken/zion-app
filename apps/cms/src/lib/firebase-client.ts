"use client";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, inMemoryPersistence, setPersistence, type Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const clientConfigured = Object.values(config).every(Boolean);

let auth: Auth | null = null;
/** Client SDK is used only to exchange a Google sign-in for an ID token; the session lives in an httpOnly cookie. */
export async function clientAuth(): Promise<Auth> {
  if (auth) return auth;
  const app = getApps()[0] ?? initializeApp(config);
  auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  return auth;
}
