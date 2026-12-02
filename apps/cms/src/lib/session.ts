import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth, adminDb } from "./firebase-admin";

export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

/** Admin ids are the lowercased email, matching `admins/{email}` and firestore.rules. */
export const emailKey = (email: string | null | undefined) => String(email ?? "").trim().toLowerCase();

export interface SessionUser {
  uid: string;
  email: string | null;
}
export interface AdminUser extends SessionUser {
  email: string;
}

/** True when `admins/{email}` exists. Checked on every request, so removing an admin takes effect immediately. */
export async function isAdminEmail(email: string | null | undefined): Promise<boolean> {
  const key = emailKey(email);
  if (!key) return false;
  return (await adminDb().collection("admins").doc(key).get()).exists;
}

/** Verifies the session cookie (with revocation check). Returns null when absent/invalid. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(value, true);
    return { uid: decoded.uid, email: decoded.email ?? null };
  } catch {
    return null;
  }
});

const getAdmin = cache(async (): Promise<AdminUser | "anon" | "denied"> => {
  const user = await getSessionUser();
  if (!user) return "anon";
  if (!user.email || !(await isAdminEmail(user.email))) return "denied";
  return { ...user, email: user.email };
});

/** For pages: redirects to /login unless the caller is signed in and on the admin list. */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (admin === "anon") redirect("/login");
  if (admin === "denied") redirect("/login?denied=1");
  return admin;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (typeof admin === "string") throw new Error("Not authorised.");
  return admin;
}
