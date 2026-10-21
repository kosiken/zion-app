"use server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase-admin";
import { ID_PATTERN } from "@/lib/content";
import { cycleSchema, lagosInputToMs } from "@/lib/leaderboard";
import { requireEditor } from "@/lib/session";
import type { ActionResult } from "./actions";

const cycles = () => adminDb().collection("leaderboardCycles");
const tsMs = (v: unknown): number => (v instanceof Timestamp ? v.toMillis() : 0);

class UserError extends Error {}

async function authorised(): Promise<boolean> {
  try {
    await requireEditor();
    return true;
  } catch {
    return false;
  }
}

/** Creates (id null) or edits a cycle. Runs in a transaction so overlap checks can't race. */
export async function saveCycle(id: string | null, values: unknown): Promise<ActionResult> {
  if (!(await authorised())) return { ok: false, error: "Your session has expired or you lack editor access. Sign in again." };
  if (id !== null && !ID_PATTERN.test(id)) return { ok: false, error: "Invalid cycle id." };
  const parsed = cycleSchema.safeParse(values);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const startMs = lagosInputToMs(parsed.data.startAt);
  const endMs = lagosInputToMs(parsed.data.endAt);
  if (startMs === null || endMs === null) return { ok: false, error: "Invalid date." };

  const db = adminDb();
  try {
    const savedId = await db.runTransaction(async (tx) => {
      const all = await tx.get(cycles());
      const now = Date.now();
      const existing = id ? all.docs.find((d) => d.id === id) : undefined;
      if (id && !existing) throw new UserError("That cycle no longer exists.");
      if (existing) {
        const oldStart = tsMs(existing.get("startAt"));
        const oldEnd = tsMs(existing.get("endAt"));
        if (oldStart <= now && startMs !== oldStart) throw new UserError("This cycle has started, so its start time can't change.");
        if (endMs !== oldEnd && endMs <= now) throw new UserError("The end time can't be in the past. Use End now to close an active cycle.");
      } else if (endMs <= now) {
        throw new UserError("The end time must be in the future.");
      }
      const clash = all.docs.find((d) => d.id !== id && startMs < tsMs(d.get("endAt")) && tsMs(d.get("startAt")) < endMs);
      if (clash) throw new UserError(`Overlaps “${String(clash.get("title") ?? clash.id)}”. Cycles can't overlap.`);
      const data = { title: parsed.data.title, startAt: Timestamp.fromMillis(startMs), endAt: Timestamp.fromMillis(endMs), updatedAt: FieldValue.serverTimestamp() };
      if (existing) {
        tx.update(existing.ref, data);
        return existing.id;
      }
      const ref = cycles().doc();
      tx.create(ref, { ...data, createdAt: FieldValue.serverTimestamp() });
      return ref.id;
    });
    revalidatePath("/leaderboard", "layout");
    return { ok: true, id: savedId, message: "Saved." };
  } catch (error) {
    return { ok: false, error: error instanceof UserError ? error.message : "Save failed." };
  }
}

/** Ends an active cycle immediately (endAt = now). */
export async function endCycleNow(id: string): Promise<ActionResult> {
  if (!(await authorised())) return { ok: false, error: "Not authorised." };
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return { ok: false, error: "Bad request." };
  try {
    await adminDb().runTransaction(async (tx) => {
      const snap = await tx.get(cycles().doc(id));
      const now = Date.now();
      if (!snap.exists) throw new UserError("That cycle no longer exists.");
      if (!(tsMs(snap.get("startAt")) <= now && now < tsMs(snap.get("endAt")))) throw new UserError("Only an active cycle can be ended.");
      tx.update(snap.ref, { endAt: Timestamp.fromMillis(now), updatedAt: FieldValue.serverTimestamp() });
    });
  } catch (error) {
    return { ok: false, error: error instanceof UserError ? error.message : "Update failed." };
  }
  revalidatePath("/leaderboard", "layout");
  return { ok: true, message: "Cycle ended." };
}

/** Deletes an upcoming cycle that has no entries. Started cycles are kept for the record. */
export async function deleteCycle(id: string): Promise<ActionResult> {
  if (!(await authorised())) return { ok: false, error: "Not authorised." };
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return { ok: false, error: "Bad request." };
  try {
    await adminDb().runTransaction(async (tx) => {
      const ref = cycles().doc(id);
      const [snap, entries] = await Promise.all([tx.get(ref), tx.get(ref.collection("entries").limit(1))]);
      if (!snap.exists) throw new UserError("That cycle no longer exists.");
      if (tsMs(snap.get("startAt")) <= Date.now()) throw new UserError("Only upcoming cycles can be deleted.");
      if (!entries.empty) throw new UserError("This cycle has entries and can't be deleted.");
      tx.delete(ref);
    });
  } catch (error) {
    return { ok: false, error: error instanceof UserError ? error.message : "Delete failed." };
  }
  revalidatePath("/leaderboard", "layout");
  return { ok: true, message: "Cycle deleted." };
}
