"use server";
import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase-admin";
import { contentTypes, isTypeKey, validate } from "@/lib/content";
import { requireEditor } from "@/lib/session";
import starterBank from "@/data/trivia-seed.json";

export type ActionResult = { ok: true; id?: string; message: string } | { ok: false; error: string };

const ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export async function saveContent(type: string, id: string | null, values: unknown): Promise<ActionResult> {
  try {
    await requireEditor();
  } catch {
    return { ok: false, error: "Your session has expired or you lack editor access. Sign in again." };
  }
  if (!isTypeKey(type)) return { ok: false, error: "Unknown content type." };
  if (id !== null && !ID_PATTERN.test(id)) return { ok: false, error: "Invalid document id." };
  const checked = validate(type, values);
  if (!checked.ok) return { ok: false, error: checked.error };

  const col = adminDb().collection(contentTypes[type].collection);
  try {
    if (id) {
      await col.doc(id).update({ ...checked.data, updatedAt: FieldValue.serverTimestamp() });
    } else {
      const ref = col.doc();
      await ref.create({ ...checked.data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      id = ref.id;
    }
  } catch {
    return { ok: false, error: "Save failed. The document may no longer exist." };
  }
  revalidatePath(`/${type}`);
  return { ok: true, id, message: "Saved." };
}

export async function setPublished(type: string, id: string, published: boolean): Promise<ActionResult> {
  try {
    await requireEditor();
  } catch {
    return { ok: false, error: "Not authorised." };
  }
  if (!isTypeKey(type) || !ID_PATTERN.test(id) || typeof published !== "boolean") return { ok: false, error: "Bad request." };
  try {
    await adminDb()
      .collection(contentTypes[type].collection)
      .doc(id)
      .update({ published, updatedAt: FieldValue.serverTimestamp() });
  } catch {
    return { ok: false, error: "Update failed." };
  }
  revalidatePath(`/${type}`);
  return { ok: true, message: published ? "Published." : "Unpublished." };
}

/** Imports bundled trivia as unpublished drafts with stable starter-NNN ids. Never overwrites existing docs. */
export async function importStarterBank(): Promise<ActionResult> {
  try {
    await requireEditor();
  } catch {
    return { ok: false, error: "Not authorised." };
  }
  const db = adminDb();
  const col = db.collection("triviaQuestions");
  try {
    const imported = await db.runTransaction(async (tx) => {
      const refs = starterBank.map((item) => col.doc(item.id));
      const snaps = await tx.getAll(...refs);
      let count = 0;
      snaps.forEach((snap, i) => {
        if (snap.exists) return;
        const item = starterBank[i]!;
        const checked = validate("trivia", { ...item, published: false });
        if (!checked.ok) return;
        tx.create(refs[i]!, { ...checked.data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        count++;
      });
      return count;
    });
    revalidatePath("/trivia");
    return imported === 0
      ? { ok: true, message: "All starter questions are already here." }
      : { ok: true, message: `${imported} drafts imported. Review them before publishing.` };
  } catch {
    return { ok: false, error: "Import failed." };
  }
}
