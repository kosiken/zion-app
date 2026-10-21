"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { applyRole, INVITES_COLLECTION, listEditors } from "@/lib/editors";
import { ROLES } from "@/lib/roles";
import { requireOwner, type Editor } from "@/lib/session";
import type { ActionResult } from "./actions";

const changeSchema = z.object({ uid: z.string().min(1).max(128), role: z.enum([...ROLES, "none"]) });
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
const inviteSchema = z.object({ email: emailSchema, role: z.enum(ROLES) });

async function owner(): Promise<Editor | null> {
  try {
    return await requireOwner();
  } catch {
    return null;
  }
}

function isNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "auth/user-not-found";
}

/** Existing Firebase user: role set directly. Otherwise a pending invite claimed on their first Google sign-in. */
export async function inviteEditor(input: unknown): Promise<ActionResult> {
  const me = await owner();
  if (!me) return { ok: false, error: "Not authorised." };
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a valid email and role." };
  const { email, role } = parsed.data;
  try {
    let uid: string | null = null;
    try {
      uid = (await adminAuth().getUserByEmail(email)).uid;
    } catch (error) {
      if (!isNotFound(error)) throw error;
    }
    const inviteRef = adminDb().collection(INVITES_COLLECTION).doc(email);
    if (uid) {
      if (uid === me.uid) return { ok: false, error: "You cannot change your own role." };
      if (role !== "owner" && !(await otherOwnerExists(uid))) return { ok: false, error: "There must always be at least one owner." };
      await applyRole(uid, role);
      await inviteRef.delete();
      revalidatePath("/editors");
      return { ok: true, message: `${email} is now ${role === "owner" ? "an owner" : "an editor"}.` };
    }
    await inviteRef.set({ role, invitedBy: { uid: me.uid, email: me.email }, createdAt: FieldValue.serverTimestamp() });
    revalidatePath("/editors");
    return { ok: true, message: `Invited ${email} as ${role}. They get access the first time they sign in with that Google account.` };
  } catch {
    return { ok: false, error: "Invite failed." };
  }
}

export async function cancelInvite(input: unknown): Promise<ActionResult> {
  const me = await owner();
  if (!me) return { ok: false, error: "Not authorised." };
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Bad request." };
  try {
    await adminDb().collection(INVITES_COLLECTION).doc(parsed.data).delete();
  } catch {
    return { ok: false, error: "Cancel failed." };
  }
  revalidatePath("/editors");
  return { ok: true, message: "Invite cancelled." };
}

/** True when some owner other than `uid` exists (so `uid` may be demoted/removed). */
async function otherOwnerExists(uid: string): Promise<boolean> {
  return (await listEditors()).some((e) => e.role === "owner" && e.uid !== uid);
}

export async function changeRole(input: unknown): Promise<ActionResult> {
  const me = await owner();
  if (!me) return { ok: false, error: "Not authorised." };
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Bad request." };
  const { uid, role } = parsed.data;
  if (uid === me.uid) return { ok: false, error: "You cannot change or remove your own access." };
  try {
    if (role !== "owner" && !(await otherOwnerExists(uid))) return { ok: false, error: "There must always be at least one owner." };
    await applyRole(uid, role === "none" ? null : role);
  } catch {
    return { ok: false, error: "Update failed." };
  }
  revalidatePath("/editors");
  return { ok: true, message: role === "none" ? "Access removed." : `Role set to ${role}.` };
}
