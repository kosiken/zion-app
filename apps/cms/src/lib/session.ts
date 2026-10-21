import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "./firebase-admin";
import { roleFromClaims, type Role } from "./roles";

export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export interface SessionUser {
  uid: string;
  email: string | null;
  /** null when the user has no CMS role. */
  role: Role | null;
}
export interface Editor extends SessionUser {
  role: Role;
}

/**
 * Verifies the session cookie (with revocation check). Returns null when absent/invalid.
 * Access comes from the `role` custom claim baked into the cookie; role changes revoke refresh
 * tokens, which makes verifySessionCookie(…, true) reject cookies minted before the change.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(value, true);
    return { uid: decoded.uid, email: decoded.email ?? null, role: roleFromClaims(decoded) };
  } catch {
    return null;
  }
}

/** For pages: redirects to /login unless the caller is a signed-in owner or editor. */
export async function requireEditorPage(): Promise<Editor> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.role) redirect("/login?denied=1");
  return { ...user, role: user.role };
}

/** For owner-only pages: editors are sent home. */
export async function requireOwnerPage(): Promise<Editor> {
  const user = await requireEditorPage();
  if (user.role !== "owner") redirect("/");
  return user;
}

/** For server actions: throws instead of redirecting. */
export async function requireEditor(): Promise<Editor> {
  const user = await getSessionUser();
  if (!user?.role) throw new Error("Not authorised.");
  return { ...user, role: user.role };
}

export async function requireOwner(): Promise<Editor> {
  const user = await requireEditor();
  if (user.role !== "owner") throw new Error("Not authorised.");
  return user;
}
