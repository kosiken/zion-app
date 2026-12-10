"use server";
// Roots Academy: course content (rootsCourses/101) and certificate confirmation. Firestore rules deny client
// writes to both, so everything goes through the Admin SDK here.
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/firebase-admin";
import { CERT_NUMBER, ROOTS_COURSE_ID, rootsCourseSchema, type Certificate, type RootsCourse } from "@/lib/roots";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "./actions";

const NO_AUTH = "Your session has expired or you lack editor access. Sign in again.";

async function admin(): Promise<string | null> {
  try {
    return (await requireAdmin()).email;
  } catch {
    return null;
  }
}

/** The saved course (without stamps), or null when nothing has been saved yet. */
export async function loadRootsCourse(): Promise<{ ok: true; course: Partial<RootsCourse> | null } | { ok: false; error: string }> {
  if (!(await admin())) return { ok: false, error: NO_AUTH };
  try {
    const snap = await adminDb().collection("rootsCourses").doc(ROOTS_COURSE_ID).get();
    if (!snap.exists) return { ok: true, course: null };
    const { updatedAt: _a, updatedBy: _b, ...course } = snap.data() as Record<string, unknown>;
    return { ok: true, course: course as Partial<RootsCourse> };
  } catch {
    return { ok: false, error: "Couldn't load from Firebase." };
  }
}

export async function saveRootsCourse(values: unknown): Promise<ActionResult> {
  const email = await admin();
  if (!email) return { ok: false, error: NO_AUTH };
  const parsed = rootsCourseSchema.safeParse(values);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: i ? `${i.path.join(".")}: ${i.message}` : "Invalid course." };
  }
  try {
    await adminDb().collection("rootsCourses").doc(ROOTS_COURSE_ID)
      .set({ ...parsed.data, updatedAt: FieldValue.serverTimestamp(), updatedBy: email });
  } catch {
    return { ok: false, error: "Couldn't save. Check your connection and that you're an admin." };
  }
  revalidatePath("/roots");
  return {
    ok: true,
    message: parsed.data.published
      ? "Published. Phones pick it up the next time Roots opens."
      : "Saved as a draft. The app keeps its built-in course until you publish.",
  };
}

const toMs = (v: unknown): number => (v instanceof Timestamp ? v.toMillis() : typeof v === "number" ? v : Number(v) || 0);

export async function listCertificates(): Promise<{ ok: true; rows: Certificate[] } | { ok: false; error: string }> {
  if (!(await admin())) return { ok: false, error: NO_AUTH };
  try {
    const snap = await adminDb().collection("certificates").get();
    const rows = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id, number: String(x.number ?? d.id), name: String(x.name ?? ""), course: String(x.course ?? ""),
        issuedAt: toMs(x.issuedAt), uid: String(x.uid ?? ""), confirmed: x.confirmed === true,
        ...(x.confirmedBy ? { confirmedBy: String(x.confirmedBy) } : {}),
      };
    });
    return { ok: true, rows: rows.sort((a, b) => b.issuedAt - a.issuedAt) };
  } catch {
    return { ok: false, error: "Couldn't load certificates." };
  }
}

export async function setCertificateConfirmed(number: string, confirmed: boolean): Promise<ActionResult> {
  const email = await admin();
  if (!email) return { ok: false, error: NO_AUTH };
  if (!CERT_NUMBER.test(number) || typeof confirmed !== "boolean") return { ok: false, error: "Bad request." };
  try {
    await adminDb().collection("certificates").doc(number).update({ confirmed, confirmedBy: email });
  } catch {
    return { ok: false, error: "Couldn't update." };
  }
  revalidatePath("/verify");
  return { ok: true, message: confirmed ? "Confirmed." : "Confirmation removed." };
}
