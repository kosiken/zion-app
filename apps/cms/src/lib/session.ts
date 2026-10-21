import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth, adminDb } from "./firebase-admin";

export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export interface Editor {
  uid: string;
  email: string | null;
}

/** Editor access is still governed by triviaEditors/{uid}.enabled == true (now gates the whole CMS). */
export async function isEditor(uid: string): Promise<boolean> {
  const snap = await adminDb().collection("triviaEditors").doc(uid).get();
  return snap.exists && snap.get("enabled") === true;
}

/** Verifies the session cookie (with revocation check). Returns null when absent/invalid. */
export async function getSessionUser(): Promise<{ uid: string; email: string | null } | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(value, true);
    return { uid: decoded.uid, email: decoded.email ?? null };
  } catch {
    return null;
  }
}

/** For pages: redirects to /login unless the caller is a signed-in, enabled editor. */
export async function requireEditorPage(): Promise<Editor> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!(await isEditor(user.uid))) redirect("/login?denied=1");
  return user;
}

/** For server actions: throws instead of redirecting. */
export async function requireEditor(): Promise<Editor> {
  const user = await getSessionUser();
  if (!user || !(await isEditor(user.uid))) throw new Error("Not authorised.");
  return user;
}
