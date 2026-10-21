import "server-only";
import type { UserRecord } from "firebase-admin/auth";
import type { Timestamp } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "./firebase-admin";
import { roleFromClaims, type Role } from "./roles";

/** Pending invites, keyed by lowercased email. Claimed (and deleted) on the invitee's first Google sign-in. */
export const INVITES_COLLECTION = "cmsInvites";

export interface EditorRow {
  uid: string;
  email: string;
  role: Role;
  lastSignIn: string | null;
}

export interface InviteRow {
  email: string;
  role: Role;
  invitedBy: string | null;
  createdAt: string | null;
}

function toRow(user: UserRecord): EditorRow | null {
  const role = roleFromClaims(user.customClaims ?? {});
  if (!role) return null;
  return {
    uid: user.uid,
    email: user.email ?? "(no email)",
    role,
    lastSignIn: user.metadata.lastSignInTime ?? null,
  };
}

/** Every user with a CMS role (pages through all Auth users; fine for small projects). */
export async function listEditors(): Promise<EditorRow[]> {
  const rows: EditorRow[] = [];
  let pageToken: string | undefined;
  do {
    const page = await adminAuth().listUsers(1000, pageToken);
    for (const user of page.users) {
      const row = toRow(user);
      if (row) rows.push(row);
    }
    pageToken = page.pageToken;
  } while (pageToken);
  return rows.sort((a, b) => (a.role === b.role ? a.email.localeCompare(b.email) : a.role === "owner" ? -1 : 1));
}

/** Pending invites, newest first. */
export async function listInvites(): Promise<InviteRow[]> {
  const snap = await adminDb().collection(INVITES_COLLECTION).get();
  const rows: InviteRow[] = [];
  for (const doc of snap.docs) {
    const data = doc.data();
    const role = roleFromClaims(data);
    if (!role) continue;
    const by = data.invitedBy as { uid?: unknown; email?: unknown } | undefined;
    const createdAt = data.createdAt as Timestamp | undefined;
    rows.push({
      email: doc.id,
      role,
      invitedBy: typeof by?.email === "string" ? by.email : typeof by?.uid === "string" ? by.uid : null,
      createdAt: createdAt && typeof createdAt.toDate === "function" ? createdAt.toDate().toISOString() : null,
    });
  }
  return rows.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** Sets (or with null, removes) the role claim, keeping other claims, then revokes refresh tokens. */
export async function applyRole(uid: string, role: Role | null): Promise<void> {
  const auth = adminAuth();
  const user = await auth.getUser(uid);
  const claims: Record<string, unknown> = { ...(user.customClaims ?? {}) };
  if (role) claims.role = role;
  else delete claims.role;
  await auth.setCustomUserClaims(uid, claims);
  await auth.revokeRefreshTokens(uid);
}

/**
 * Claims a pending invite for a signed-in user: reads and deletes `cmsInvites/{email}` in a transaction and
 * sets the role claim (keeping other claims). Returns the granted role, or null when there is no invite.
 * Tokens are not revoked: the caller refreshes its ID token to pick up the claim.
 */
export async function claimInvite(uid: string, email: string): Promise<Role | null> {
  const db = adminDb();
  const ref = db.collection(INVITES_COLLECTION).doc(email.toLowerCase());
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return null;
    const role = roleFromClaims(snap.data() ?? {});
    tx.delete(ref);
    if (!role) return null;
    // Idempotent, so safe if the transaction retries.
    const user = await adminAuth().getUser(uid);
    await adminAuth().setCustomUserClaims(uid, { ...(user.customClaims ?? {}), role });
    return role;
  });
}
