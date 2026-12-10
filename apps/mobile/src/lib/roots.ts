// Roots Academy progress: lessons, reflections, quizzes, live classes and the
// membership certificate. Kept on the phone and copied to users/{uid}/roots/progress.
import { getJSON, setJSON } from "./storage";
import { getFirestoreModule, firestoreInstance, authInstance } from "./firebase";
import { COURSES, LIVE_CLASS, PASS_MARK, ATTEMPTS, CLASSES_NEEDED } from "../data/roots";
import type { RootsClassSchedule, RootsCourse, RootsLesson, RootsWeek } from "../data/roots";
import { CHURCH } from "../config";

export interface RootsQuizRecord { attempts: number[]; best: number; at: number }
export interface RootsCertificate { number: string; name: string; issuedAt: number }
/** users/{uid}/roots/progress, and the copy on the phone. Maps hold epoch ms. */
export interface RootsState {
  enrolled: Record<string, number>;
  lessons: Record<string, number>;
  reflections: Record<string, { text: string; at: number }>;
  quizzes: Record<string, RootsQuizRecord>;
  classes: Record<string, number>;
  certificates: Record<string, RootsCertificate>;
  updatedAt: number;
}

const KEY = "zion.roots";
const EMPTY: RootsState = { enrolled: {}, lessons: {}, reflections: {}, quizzes: {}, classes: {}, certificates: {}, updatedAt: 0 };

export async function getRoots(): Promise<RootsState> {
  return { ...EMPTY, ...((await getJSON<Partial<RootsState>>(KEY)) || {}) };
}

let timer: ReturnType<typeof setTimeout> | null = null;
async function save(next: RootsState): Promise<RootsState> {
  next.updatedAt = Date.now();
  await setJSON(KEY, next);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => push(next), 1200);
  return next;
}

function cloud() {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  const uid = authInstance()?.currentUser?.uid;
  if (!mod || !db || !uid) return null;
  return { mod, ref: mod.doc(db, "users", uid, "roots", "progress") };
}
async function push(state: RootsState) {
  const c = cloud();
  if (!c) return;
  try { await c.mod.setDoc(c.ref, state); } catch { /* offline */ }
}
export async function syncRoots(): Promise<RootsState> {
  const c = cloud();
  if (!c) return getRoots();
  try {
    const snap = await c.mod.getDoc(c.ref);
    const local = await getRoots();
    const remote = snap.exists() ? (snap.data() as Partial<RootsState>) : null;
    if (remote && (remote.updatedAt || 0) > (local.updatedAt || 0)) {
      const merged = { ...EMPTY, ...remote };
      await setJSON(KEY, merged);
      return merged;
    }
    if (local.updatedAt) await push(local);
    return local;
  } catch { return getRoots(); }
}

export async function enroll(courseId: string): Promise<RootsState> {
  const s = await getRoots();
  if (s.enrolled[courseId]) return s;
  return save({ ...s, enrolled: { ...s.enrolled, [courseId]: Date.now() } });
}
export async function completeLesson(id: string): Promise<RootsState> {
  const s = await getRoots();
  return save({ ...s, lessons: { ...s.lessons, [id]: s.lessons[id] || Date.now() } });
}
export async function saveReflection(weekId: string, text: string): Promise<RootsState> {
  const s = await getRoots();
  return save({ ...s, reflections: { ...s.reflections, [weekId]: { text, at: Date.now() } } });
}
export async function recordQuiz(quizId: string, score: number): Promise<RootsState> {
  const s = await getRoots();
  const prev = s.quizzes[quizId] || { attempts: [] };
  const attempts = [...prev.attempts, score];
  return save({ ...s, quizzes: { ...s.quizzes, [quizId]: { attempts, best: Math.max(...attempts), at: Date.now() } } });
}
export async function markClass(weekId: string): Promise<RootsState> {
  const s = await getRoots();
  return save({ ...s, classes: { ...s.classes, [weekId]: s.classes[weekId] || Date.now() } });
}

// ── Live class schedule (all times are Lagos time, UTC+1 all year) ──────────
export interface ClassOccurrence { start: number; end: number; fixed: boolean }
const HOUR = 3600000;
const lagosParts = (ms: number) => { const d = new Date(ms + HOUR); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; };
const fromLagos = (y: number, m: number, d: number, hh: number, mm: number) => Date.UTC(y, m, d, hh - 1, mm);
const hm = (t: string | undefined): [number, number] => { const [h, m] = String(t || "17:00").split(":").map(Number); return [h || 0, m || 0]; };

export function scheduleFor(course: RootsCourse | null | undefined, weekId: string): RootsClassSchedule {
  return { weekday: 6, time: "17:00", minutes: 60, date: "", link: "", ...(course?.schedule?.[weekId] || {}) };
}
// The first class for this week that hasn't finished by `anchor`.
export function occurrenceAfter(sched: RootsClassSchedule, anchor: number): ClassOccurrence {
  const [h, m] = hm(sched.time);
  const len = (Number(sched.minutes) || 60) * 60000;
  if (sched.date && /^\d{4}-\d{2}-\d{2}$/.test(sched.date)) {
    const [y, mo, d] = sched.date.split("-").map(Number);
    const start = fromLagos(y, mo - 1, d, h, m);
    return { start, end: start + len, fixed: true };
  }
  const L = lagosParts(anchor);
  const diff = ((Number(sched.weekday) || 0) - L.wd + 7) % 7;
  let start = fromLagos(L.y, L.m, L.d + diff, h, m);
  if (start + len <= anchor) start += 7 * 24 * HOUR;
  return { start, end: start + len, fixed: false };
}
export function classLink(course: RootsCourse | null | undefined, weekId: string): string {
  return scheduleFor(course, weekId).link || course?.classLink || CHURCH.rootsClassLink || CHURCH.prayerMeetLink;
}
export function fmtClass(ms: number, withDay = true): string {
  const d = new Date(ms + HOUR);
  const h = d.getUTCHours(), mi = d.getUTCMinutes();
  const time = `${((h + 11) % 12) + 1}${mi ? ":" + String(mi).padStart(2, "0") : ""} ${h < 12 ? "a.m." : "p.m."}`;
  if (!withDay) return time;
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return `${day} · ${time}`;
}
export function weeklyLabel(course: RootsCourse, weekId: string): string {
  const sc = scheduleFor(course, weekId);
  if (sc.date) return fmtClass(occurrenceAfter(sc, 0).start);
  const days = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  const [h, m] = hm(sc.time);
  return `${days[Number(sc.weekday) || 0]} · ${fmtClass(fromLagos(2026, 0, 4, h, m), false)}`;
}

// When each week opens and when its class is, for this member.
export interface WeekTimeline { opensAt: number; deps?: string[]; cls?: ClassOccurrence; open?: boolean }
export function timeline(s: RootsState, course: RootsCourse, now = Date.now()): Record<string, WeekTimeline> {
  const enrolledAt = s.enrolled?.[course.id] || now;
  const out: Record<string, WeekTimeline> = {};
  const get = (w: RootsWeek): WeekTimeline => {
    if (out[w.id]) return out[w.id];
    out[w.id] = { opensAt: enrolledAt }; // guards against loops in a bad unlock map
    const deps = (course.unlock?.[w.id] || []).map((id) => course.weeks.find((x) => x.id === id)).filter((x): x is RootsWeek => !!x);
    const opensAt = deps.length ? Math.max(enrolledAt, ...deps.map((d) => get(d).cls?.end || enrolledAt)) : enrolledAt;
    const cls = occurrenceAfter(scheduleFor(course, w.id), opensAt);
    out[w.id] = { opensAt, deps: deps.map((d) => d.id), cls, open: now >= opensAt || (!s.enrolled?.[course.id] && !deps.length) };
    return out[w.id];
  };
  course.weeks.forEach(get);
  return out;
}

// ── Derived state ────────────────────────────────────────────────────────────
export interface QuizState { passed: boolean; left: number; best: number | null; tried: boolean; locked: boolean }
export const quizState = (s: RootsState, id: string): QuizState => {
  const q = s.quizzes[id];
  const passed = !!q && q.best >= PASS_MARK;
  const left = Math.max(0, ATTEMPTS - (q?.attempts?.length || 0));
  return { passed, left, best: q?.best ?? null, tried: !!q, locked: !passed && left === 0 };
};

export interface WeekProgress {
  lessonsDone: number;
  quiz: QuizState;
  reflected: boolean;
  attended: boolean;
  done: number;
  parts: number;
  complete: boolean;
  open: boolean;
  opensAt?: number;
  deps: string[];
  cls?: ClassOccurrence;
}
export function weekProgress(s: RootsState, week: RootsWeek, t?: WeekTimeline): WeekProgress {
  const lessonsDone = week.lessons.filter((l) => s.lessons[l.id]).length;
  const quiz = quizState(s, week.id);
  const reflected = !!s.reflections[week.id]?.text;
  const attended = !!s.classes[week.id];
  const parts = week.lessons.length + 3; // lessons + reflection + quiz + class
  const done = lessonsDone + (reflected ? 1 : 0) + (quiz.passed ? 1 : 0) + (attended ? 1 : 0);
  return {
    lessonsDone, quiz, reflected, attended, done, parts,
    complete: lessonsDone === week.lessons.length && quiz.passed && reflected,
    open: t ? !!t.open : true, opensAt: t?.opensAt, deps: t?.deps || [], cls: t?.cls,
  };
}

export type RootsNext =
  | { kind: "wait"; week: RootsWeek; at: number }
  | { kind: "lesson"; week: RootsWeek; lesson: RootsLesson }
  | { kind: "reflection"; week: RootsWeek }
  | { kind: "quiz"; week: RootsWeek }
  | { kind: "final" };
export type UpcomingClass = ClassOccurrence & { week: RootsWeek };
export interface CourseProgress {
  course: RootsCourse;
  weeks: WeekProgress[];
  classes: number;
  needed: number;
  final: QuizState;
  pct: number;
  canTakeFinal: boolean;
  graduated: boolean;
  next: RootsNext | null;
  upcoming: UpcomingClass | null;
  liveNow: UpcomingClass | null;
  enrolled: boolean;
}

export function courseProgress(s: RootsState, courseId = "101", now = Date.now()): CourseProgress | null {
  const c = COURSES[courseId];
  if (!c) return null;
  const t = timeline(s, c, now);
  const weeks = c.weeks.map((w) => weekProgress(s, w, t[w.id]));
  const classes = weeks.filter((w) => w.attended).length;
  const final = quizState(s, `${courseId}-final`);
  const parts = weeks.reduce((a, w) => a + w.parts, 0) + 1;
  const done = weeks.reduce((a, w) => a + w.done, 0) + (final.passed ? 1 : 0);
  const weeksDone = weeks.every((w) => w.complete);
  const canTakeFinal = weeksDone;
  const needed = Math.min(CLASSES_NEEDED, c.weeks.length);
  const graduated = final.passed && weeksDone && classes >= needed;
  // Next thing to do.
  let next: RootsNext | null = null;
  for (let i = 0; i < c.weeks.length && !next; i++) {
    const w = c.weeks[i], p = weeks[i];
    if (p.complete) continue;
    if (!p.open) { next = { kind: "wait", week: w, at: p.opensAt ?? now }; break; }
    const l = w.lessons.find((x) => !s.lessons[x.id]);
    if (l) next = { kind: "lesson", week: w, lesson: l };
    else if (!p.reflected) next = { kind: "reflection", week: w };
    else if (!p.quiz.passed && !p.quiz.locked) next = { kind: "quiz", week: w };
  }
  if (!next && canTakeFinal && !final.passed && !final.locked) next = { kind: "final" };
  // The class to show on the Roots page: the next one that hasn't finished.
  const upcoming = c.weeks
    .flatMap((w, i) => { const cls = weeks[i].cls; return cls ? [{ week: w, ...cls }] : []; })
    .filter((x) => x.end > now)
    .sort((a, b) => a.start - b.start)[0] || null;
  const liveNow = upcoming && now >= upcoming.start - LIVE_CLASS.openEarly * 60000 && now <= upcoming.end ? upcoming : null;
  return { course: c, weeks, classes, needed, final, pct: done / parts, canTakeFinal, graduated, next, upcoming, liveNow, enrolled: !!s.enrolled[courseId] };
}

export function untilText(ms: number, now = Date.now()): string {
  const mins = Math.round((ms - now) / 60000);
  if (mins <= 0) return "now";
  if (mins < 60) return `in ${mins} min`;
  if (mins < 24 * 60) return `in ${Math.floor(mins / 60)}h ${mins % 60}m`;
  const days = Math.round(mins / 1440);
  return days <= 6 ? `in ${days} day${days > 1 ? "s" : ""} · ${fmtClass(ms)}` : fmtClass(ms);
}

// Certificate number: ZR101-YYYY-XXXXXX (stable per member and course).
export function certificateNumber(uid: string | null | undefined, courseId: string, year: number): string {
  let h = 2166136261;
  for (const ch of `${uid || "local"}:${courseId}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return `ZR${courseId}-${year}-${(h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6)}`;
}
export async function issueCertificate(courseId: string, name: string): Promise<RootsState> {
  const s = await getRoots();
  if (s.certificates[courseId]) return s;
  const uid = authInstance()?.currentUser?.uid;
  const year = new Date().getFullYear();
  return save({ ...s, certificates: { ...s.certificates, [courseId]: { number: certificateNumber(uid, courseId, year), name, issuedAt: Date.now() } } });
}

// Next Certificate Sunday: last Sunday of March, June, September, December.
export function nextCertificateSunday(from: Date = new Date()): Date | null {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let k = 0; k < 13; k++) {
    const y = from.getFullYear() + Math.floor((from.getMonth() + k) / 12), m = (from.getMonth() + k) % 12;
    if (m % 3 !== 2) continue; // March, June, September, December
    const last = new Date(y, m + 1, 0);
    last.setDate(last.getDate() - last.getDay());
    if (last >= today) return last;
  }
  return null;
}

// Public record for the QR check (zion-tcog.web.app/verify?c=…). Members can
// only create their own, unconfirmed; the Roots team confirms it from the
// dashboard after checking quizzes and class attendance.
export async function publishCertificate(courseId: string, cert: RootsCertificate | null | undefined): Promise<void> {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  const uid = authInstance()?.currentUser?.uid;
  if (!mod || !db || !uid || !cert?.number) return;
  try {
    const ref = mod.doc(db, "certificates", cert.number);
    const snap = await mod.getDoc(ref);
    if (snap.exists()) return;
    await mod.setDoc(ref, { number: cert.number, name: cert.name, course: courseId, issuedAt: cert.issuedAt, uid, confirmed: false });
  } catch { /* offline: tried again next time the certificate opens */ }
}
