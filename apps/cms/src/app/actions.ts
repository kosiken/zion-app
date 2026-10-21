"use server";
import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase-admin";
import { contentTypes, ID_PATTERN, isTypeKey, STARTER_SETS, starterSetId, validate, type TypeKey } from "@/lib/content";
import { requireEditor } from "@/lib/session";
import starterBank from "@/data/trivia-seed.json";

export type ActionResult = { ok: true; id?: string; message: string } | { ok: false; error: string };

/** Trivia (sets and questions) all live under /trivia. */
function revalidateType(type: TypeKey) {
  if (type === "trivia" || type === "trivia-sets") revalidatePath("/trivia", "layout");
  else revalidatePath(`/${type}`);
}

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

  if (type === "trivia") {
    const setId = checked.data.setId;
    const setSnap = typeof setId === "string" ? await adminDb().collection("triviaSets").doc(setId).get() : null;
    if (!setSnap?.exists) return { ok: false, error: "Choose a set that exists." };
  }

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
  revalidateType(type);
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
  revalidateType(type);
  return { ok: true, message: published ? "Published." : "Unpublished." };
}

/**
 * Imports bundled trivia as unpublished drafts with stable starter-NNN ids, plus the starter sets
 * trivia-1..trivia-4 (unpublished). Never overwrites existing docs.
 */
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
      const setCol = db.collection("triviaSets");
      const setRefs = STARTER_SETS.map((s) => setCol.doc(s.id));
      const refs = starterBank.map((item) => col.doc(item.id));
      const [setSnaps, snaps] = await Promise.all([tx.getAll(...setRefs), tx.getAll(...refs)]);
      setSnaps.forEach((snap, i) => {
        if (snap.exists) return;
        const s = STARTER_SETS[i]!;
        tx.create(setRefs[i]!, {
          title: s.title,
          order: s.order,
          retryable: true,
          published: false,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
      });
      let count = 0;
      snaps.forEach((snap, i) => {
        if (snap.exists) return;
        const item = starterBank[i]!;
        const checked = validate("trivia", { ...item, setId: starterSetId(item.id) ?? "", published: false });
        if (!checked.ok) return;
        tx.create(refs[i]!, { ...checked.data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        count++;
      });
      return count;
    });
    revalidateType("trivia");
    return imported === 0
      ? { ok: true, message: "All starter questions are already here." }
      : { ok: true, message: `${imported} drafts imported. Review them before publishing.` };
  } catch {
    return { ok: false, error: "Import failed." };
  }
}

/** Permanently deletes one trivia question. Sets are never deleted (unpublish instead). */
export async function deleteQuestion(id: string): Promise<ActionResult> {
  try {
    await requireEditor();
  } catch {
    return { ok: false, error: "Not authorised." };
  }
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return { ok: false, error: "Bad request." };
  const ref = adminDb().collection("triviaQuestions").doc(id);
  try {
    const snap = await ref.get();
    if (!snap.exists) return { ok: false, error: "That question no longer exists." };
    await ref.delete({ exists: true });
  } catch {
    return { ok: false, error: "Delete failed." };
  }
  revalidateType("trivia");
  return { ok: true, message: "Question deleted." };
}
