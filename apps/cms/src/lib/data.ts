import "server-only";
import type { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";
import { contentTypes, emptyValues, type FormValues, type GenericTypeKey, type TypeKey } from "./content";

export interface Row {
  id: string;
  title: string;
  subtitle: string;
  published: boolean;
  updatedAt: string | null;
  /** Sets: question counts. Set questions: difficulty. */
  column?: string;
  /** Extra pill, e.g. "Retryable" / "One try" on sets. */
  badge?: string;
}

export interface SetOption {
  id: string;
  label: string;
}

const toIso = (v: unknown) => (v && typeof (v as Timestamp).toDate === "function" ? (v as Timestamp).toDate().toISOString() : null);

interface SetInfo {
  id: string;
  title: string;
  order: number;
  retryable: boolean;
  published: boolean;
  updatedAt: string | null;
}

async function loadSets(): Promise<SetInfo[]> {
  const snap = await adminDb().collection("triviaSets").get();
  return snap.docs
    .map((d) => ({
      id: d.id,
      title: String(d.get("title") ?? ""),
      order: typeof d.get("order") === "number" ? (d.get("order") as number) : 0,
      retryable: d.get("retryable") !== false,
      published: d.get("published") === true,
      updatedAt: toIso(d.get("updatedAt")),
    }))
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/** All sets, ordered, labelled for selects ("(draft)" when unpublished). */
export async function listSetOptions(): Promise<SetOption[]> {
  return (await loadSets()).map((s) => ({ id: s.id, label: `${s.title || s.id}${s.published ? "" : " (draft)"}` }));
}

/** Trivia sets with question counts. */
export async function listSetRows(): Promise<Row[]> {
  const [sets, questions] = await Promise.all([loadSets(), adminDb().collection("triviaQuestions").get()]);
  const counts = new Map<string, { total: number; published: number }>();
  for (const q of questions.docs) {
    const setId = q.get("setId");
    if (typeof setId !== "string") continue;
    const c = counts.get(setId) ?? { total: 0, published: 0 };
    c.total++;
    if (q.get("published") === true) c.published++;
    counts.set(setId, c);
  }
  return sets.map((s) => {
    const c = counts.get(s.id) ?? { total: 0, published: 0 };
    return {
      id: s.id,
      title: s.title,
      subtitle: `Order ${s.order}`,
      published: s.published,
      updatedAt: s.updatedAt,
      column: `${c.published}/${c.total} questions published`,
      badge: s.retryable ? "Retryable" : "One try",
    };
  });
}

/** Every question (published and draft) in one set. */
export async function listSetQuestions(setId: string): Promise<Row[]> {
  const snap = await adminDb().collection("triviaQuestions").where("setId", "==", setId).get();
  return snap.docs
    .map((d): Row => ({
      id: d.id,
      title: String(d.get("q") ?? ""),
      subtitle: String(d.get("ref") ?? ""),
      published: d.get("published") === true,
      updatedAt: toIso(d.get("updatedAt")),
      column: String(d.get("difficulty") ?? ""),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** The set a question belongs to, or null if the question is missing. */
export async function questionSetId(id: string): Promise<string | null> {
  const snap = await adminDb().collection("triviaQuestions").doc(id).get();
  const setId = snap.exists ? snap.get("setId") : null;
  return typeof setId === "string" ? setId : null;
}

export async function listRows(type: GenericTypeKey): Promise<Row[]> {
  const def = contentTypes[type];
  const snap = await adminDb().collection(def.collection).get();
  return snap.docs
    .map((d): Row => ({
      id: d.id,
      title: String(d.get(def.titleField) ?? ""),
      subtitle: String(d.get(def.subtitleField) ?? ""),
      published: d.get("published") === true,
      updatedAt: toIso(d.get("updatedAt")),
    }))
    .sort((a, b) =>
      type === "verses" ? a.title.localeCompare(b.title) : b.subtitle.localeCompare(a.subtitle) || a.title.localeCompare(b.title),
    );
}

/** Loads a doc as form values, keeping only known fields. Returns null if missing. */
export async function loadValues(type: TypeKey, id: string): Promise<FormValues | null> {
  const snap = await adminDb().collection(contentTypes[type].collection).doc(id).get();
  if (!snap.exists) return null;
  const data = snap.data() ?? {};
  const values = emptyValues(type);
  for (const key of Object.keys(values)) {
    const v = data[key];
    if (key === "options") values[key] = Array.isArray(v) ? [0, 1, 2, 3].map((i) => String(v[i] ?? "")) : values[key]!;
    else if (typeof v === typeof values[key]) values[key] = v as string | number | boolean;
  }
  return values;
}
