// Roots courses as edited in the Zion Admin dashboard (rootsCourses/{id},
// readable once published). The copy is merged into COURSES in place, so every
// screen and src/lib/roots.ts use it. Falls back to the last good copy on the
// phone, then to the built-in course in src/data/roots.ts.
import { COURSES, COURSE_101, DEFAULT_SCHEDULE, DEFAULT_UNLOCK } from "../data/roots";
import type { RootsCourse, RootsQuestion, RootsWeek } from "../data/roots";
import { fetchDoc } from "./content";
import { getJSON, setJSON } from "./storage";

const KEY = "zion.rootsCourses";
const BUILT_IN: Record<string, RootsCourse> = { "101": JSON.parse(JSON.stringify(COURSE_101)) };

/** A course as it comes from Firestore: loosely shaped, normalised before use. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RawCourse = Record<string, any>;
type CourseMap = Record<string, RawCourse>;

function valid(c: RawCourse | null | undefined): c is RawCourse {
  return !!c && Array.isArray(c.weeks) && c.weeks.length > 0 && c.weeks.every((w: RawCourse) => w && w.id && Array.isArray(w.lessons));
}
const questions = (list: unknown): RootsQuestion[] =>
  (Array.isArray(list) ? list : [])
    .filter((q: RawCourse) => q && q.q && Array.isArray(q.options))
    .map((q: RawCourse) => ({ ...q, answer: Number(q.answer) || 0 }) as RootsQuestion);

function normalise(id: string, c: RawCourse): RootsCourse {
  const base: Partial<RootsCourse> = BUILT_IN[id] || {};
  const weeks: RootsWeek[] = c.weeks.map((w: RawCourse, i: number) => ({
    ...w,
    n: Number(w.n) || i + 1,
    summary: w.summary || "",
    reflection: w.reflection || "",
    lessons: (w.lessons || []).map((l: RawCourse) => ({
      ...l,
      minutes: Number(l.minutes) || 10,
      video: l.video || "",
      scriptures: Array.isArray(l.scriptures) ? l.scriptures.filter(Boolean) : [],
      notes: Array.isArray(l.notes) ? l.notes.filter((p: unknown) => String(p || "").trim()) : String(l.notes || "").split(/\n\s*\n/).filter(Boolean),
      action: l.action || "",
    })),
    quiz: questions(w.quiz).filter((q) => q.options.length >= 2),
  }));
  return {
    ...base,
    ...c,
    id,
    weeks,
    final: questions(c.final || base.final),
    schedule: { ...(id === "101" ? DEFAULT_SCHEDULE : {}), ...(c.schedule || {}) },
    unlock: c.unlock && typeof c.unlock === "object" ? c.unlock : id === "101" ? DEFAULT_UNLOCK : {},
  } as RootsCourse;
}
function apply(map: CourseMap | null | undefined) {
  for (const [id, c] of Object.entries(map || {})) {
    if (!valid(c)) continue;
    const next = normalise(id, c);
    const cur = COURSES[id] as unknown as Record<string, unknown> | undefined;
    if (cur) { for (const k of Object.keys(cur)) delete cur[k]; Object.assign(cur, next); }
    else COURSES[id] = next;
  }
}

let loaded = false;
export async function applyCachedCourses(): Promise<void> {
  apply((await getJSON<CourseMap>(KEY)) || {});
}
// Call when Roots screens open. Cheap after the first call in a session.
export async function loadCourses({ force = false }: { force?: boolean } = {}): Promise<Record<string, RootsCourse>> {
  if (!loaded) await applyCachedCourses();
  if (loaded && !force) return COURSES;
  loaded = true;
  const doc = await fetchDoc<RawCourse>("rootsCourses/101");
  if (doc && doc.published && valid(doc)) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, published, updatedAt, updatedBy, createdAt, ...course } = doc;
    await setJSON(KEY, { "101": course });
    apply({ "101": course });
  }
  return COURSES;
}
