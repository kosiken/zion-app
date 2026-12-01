// In-app Bible: chapters, search, bookmarks, highlights and reading position.
//
// Translations: the King James Version is public domain and ships inside the
// app (works offline). NKJV, ESV, NIV, NLT and NASB are copyrighted — they can
// only be shown through a licensed provider (e.g. API.Bible) once Zion has
// the publishers' permission. They're listed so members know they're coming,
// but are switched off until then. See BIBLE-TRANSLATIONS.md.
import { KJV_BOOKS, loadKjvBook, type BibleBook, type BookText, type Testament } from "../data/kjv";
import type { BibleState } from "@zion/models";

export type { BibleBook, BookText, Testament };

export type TranslationId = "KJV" | "BSB" | "NHEB" | "ASV" | "NKJV" | "ESV" | "NIV" | "NLT" | "NASB";
export interface Translation {
  id: TranslationId;
  name: string;
  available: boolean;
  bundled?: boolean;
  note?: string;
}
export interface ChapterResult {
  verses: string[];
  translation: string;
  fallback?: boolean;
}
export interface CompareRow {
  id: TranslationId;
  name: string;
  text: string;
  ok: boolean;
}
export interface HighlightColor {
  id: string;
  color: string;
  label: string;
}
/** A chapter position. */
export interface ChapterRef {
  b: number;
  c: number;
}
/** Parsed "John 3:16-18" → { b: 43, c: 3, v: 16, v2: 18 }. */
export interface ParsedReference extends ChapterRef {
  v: number | null;
  v2: number | null;
}
export interface SearchHit {
  b: number;
  c: number;
  v: number;
  text: string;
}
export type SearchScope = "all" | Testament | number | string;
export interface SearchOptions {
  scope?: SearchScope;
  limit?: number;
  onProgress?: (fraction: number, found: number) => void;
}
/** Local Bible state. bookmarks/highlights/updatedAt are synced to users/{uid}/bible/state. */
export interface LocalBibleState {
  bookmarks: BibleState["bookmarks"];
  highlights: BibleState["highlights"];
  position: ChapterRef;
  fontSize: number;
  translation: string;
  updatedAt?: number;
  /** Reader colour scheme, saved locally only. */
  readTheme?: "night" | "paper";
}
import { getJSON, setJSON } from "./storage";
import { getFirestoreModule, firestoreInstance, authInstance } from "./firebase";

export const BOOKS: BibleBook[] = KJV_BOOKS;

// Translations.
//  • KJV ships inside the app (works offline from day one).
//  • BSB, NHEB and ASV are public domain; each book is downloaded from the Zion
//    site the first time it is opened, then kept on the phone for offline use.
//  • NKJV, ESV, NIV, NLT and NASB are copyrighted: they need a publisher
//    licence (e.g. via API.Bible) before they can be shown. See BIBLE-TRANSLATIONS.md.
export const TRANSLATIONS: Translation[] = [
  { id: "KJV", name: "King James Version", available: true, bundled: true },
  { id: "BSB", name: "Berean Standard Bible", available: true, note: "Modern, accurate · public domain" },
  { id: "NHEB", name: "New Heart English Bible", available: true, note: "Modern, easy reading · public domain" },
  { id: "ASV", name: "American Standard Version", available: true, note: "Classic 1901 · public domain" },
  { id: "NKJV", name: "New King James Version", available: false },
  { id: "ESV", name: "English Standard Version", available: false },
  { id: "NIV", name: "New International Version", available: false },
  { id: "NLT", name: "New Living Translation", available: false },
  { id: "NASB", name: "New American Standard Bible", available: false },
];
export const AVAILABLE: Translation[] = TRANSLATIONS.filter((t) => t.available);
const BIBLE_BASE = "https://zion-tcog.web.app/bibles";
const bookMem = new Map<string, BookText>(); // "BSB:43" -> chapters

// Load one book of a translation (cached in memory and on the phone).
export async function loadBook(t: string | null | undefined, bookId: number | string): Promise<BookText | null | undefined> {
  if (!t || t === "KJV") return loadKjvBook(Number(bookId));
  const key = `${t}:${bookId}`;
  if (bookMem.has(key)) return bookMem.get(key);
  const storeKey = `zion.bible.${t}.${bookId}`;
  let data = await getJSON<BookText>(storeKey);
  if (!data) {
    const res = await fetch(`${BIBLE_BASE}/${t}/${String(bookId).padStart(2, "0")}.json`);
    if (!res.ok) throw new Error("offline");
    data = (await res.json()) as BookText;
    setJSON(storeKey, data);
  }
  bookMem.set(key, data);
  return data;
}

// Verses of a chapter in any translation (KJV fallback if offline).
export async function getChapterIn(t: string, bookId: number | string, chapter: number | string): Promise<ChapterResult> {
  try {
    const book = await loadBook(t, bookId);
    const ch = book?.[Number(chapter) - 1];
    if (ch && ch.length) return { verses: ch, translation: t };
  } catch { /* offline → fall back */ }
  return { verses: getChapter(bookId, chapter), translation: "KJV", fallback: t !== "KJV" };
}

// The same verse(s) in every available translation — for "Compare".
export async function compareVerses(bookId: number | string, chapter: number | string, from: number, to: number = from): Promise<CompareRow[]> {
  return Promise.all(
    AVAILABLE.map(async (t) => {
      const { verses, translation, fallback } = await getChapterIn(t.id, bookId, chapter);
      const text = verses.slice(from - 1, to).filter(Boolean).join(" ");
      return { id: t.id, name: t.name, text, ok: !fallback && translation === t.id };
    })
  );
}

export const HIGHLIGHTS: HighlightColor[] = [
  { id: "gold", color: "rgba(233,206,159,0.38)", label: "Gold" },
  { id: "green", color: "rgba(143,201,160,0.32)", label: "Green" },
  { id: "blue", color: "rgba(130,170,220,0.32)", label: "Blue" },
  { id: "rose", color: "rgba(224,138,122,0.32)", label: "Rose" },
];

const STATE_KEY = "zion.bible";

export const bookById = (id: number | string): BibleBook | undefined => BOOKS.find((b) => b.id === Number(id));
export const verseKey = (b: number, c: number, v: number) => `${b}:${c}:${v}` as const;
export function refLabel(b: number | string, c: number, v?: number | null, v2?: number | null): string {
  const book = bookById(b);
  if (!book) return "";
  return `${book.name} ${c}${v ? `:${v}${v2 && v2 !== v ? `–${v2}` : ""}` : ""}`;
}

// Returns the verses of a chapter as an array of strings (index 0 = verse 1).
export function getChapter(bookId: number | string, chapter: number | string): string[] {
  const data = loadKjvBook(Number(bookId));
  return data?.[Number(chapter) - 1] || [];
}

export function nextChapter(b: number, c: number): ChapterRef | null {
  const book = bookById(b);
  if (c < book!.chapters) return { b, c: c + 1 };
  if (b < 66) return { b: b + 1, c: 1 };
  return null;
}
export function prevChapter(b: number, c: number): ChapterRef | null {
  if (c > 1) return { b, c: c - 1 };
  if (b > 1) return { b: b - 1, c: bookById(b - 1)!.chapters };
  return null;
}

// "John 3:16", "1 cor 13", "ps 23:1-4", "Song of Solomon 2" → {b, c, v}
const ALIASES: Record<string, string> = { ps: "Psalms", psalm: "Psalms", song: "Song of Solomon", songs: "Song of Solomon", canticles: "Song of Solomon", rev: "Revelation", revelations: "Revelation", gen: "Genesis", ex: "Exodus", matt: "Matthew", mt: "Matthew", jn: "John", rom: "Romans", phil: "Philippians", heb: "Hebrews", prov: "Proverbs", eccl: "Ecclesiastes", isa: "Isaiah", jer: "Jeremiah", lam: "Lamentations", ezek: "Ezekiel", dan: "Daniel", deut: "Deuteronomy", lev: "Leviticus", num: "Numbers", josh: "Joshua", judg: "Judges", gal: "Galatians", eph: "Ephesians", col: "Colossians", jas: "James", obad: "Obadiah", hab: "Habakkuk", zech: "Zechariah", mal: "Malachi", mk: "Mark", lk: "Luke" };
export function parseReference(text: string | null | undefined): ParsedReference | null {
  const m = String(text || "").trim().match(/^([1-3]?\s*[a-z][a-z .]*?)\.?\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/i);
  if (!m) return null;
  const raw = m[1].replace(/\s+/g, " ").trim().toLowerCase();
  const name = ALIASES[raw];
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
  const target = norm(name || raw);
  const book =
    BOOKS.find((b) => norm(b.name) === target) ||
    BOOKS.find((b) => norm(b.name).startsWith(target) && target.length >= 2);
  if (!book) return null;
  const c = Math.min(Number(m[2]), book.chapters);
  const v = m[3] ? Number(m[3]) : null;
  return { b: book.id, c, v, v2: m[4] ? Number(m[4]) : null };
}

// Full-text search. Runs in small slices so the screen stays responsive.
// scope: "all" | "OT" | "NT" | book id
export async function searchBible(query: string, { scope = "all", limit = 200, onProgress }: SearchOptions = {}): Promise<SearchHit[]> {
  const words = String(query || "").toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const books = BOOKS.filter((b) => scope === "all" || b.testament === scope || b.id === Number(scope));
  const results: SearchHit[] = [];
  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const chapters = loadKjvBook(book.id) || [];
    chapters.forEach((verses, ci) => {
      verses.forEach((t, vi) => {
        if (results.length >= limit) return;
        const low = t.toLowerCase();
        if (words.every((w) => low.includes(w))) results.push({ b: book.id, c: ci + 1, v: vi + 1, text: t });
      });
    });
    onProgress && onProgress((i + 1) / books.length, results.length);
    if (results.length >= limit) break;
    await new Promise((r) => setTimeout(r, 0)); // yield to the UI
  }
  return results;
}

// ── Personal state: bookmarks, highlights, position, text size ─────────────
const EMPTY: LocalBibleState = { bookmarks: {}, highlights: {}, position: { b: 43, c: 1 }, fontSize: 18, translation: "KJV" };

export async function getBibleState(): Promise<LocalBibleState> {
  return { ...EMPTY, ...((await getJSON<Partial<LocalBibleState>>(STATE_KEY)) || {}) };
}

let pushTimer: ReturnType<typeof setTimeout> | undefined;
export async function updateBibleState(patch: Partial<LocalBibleState>): Promise<LocalBibleState> {
  const next = { ...(await getBibleState()), ...patch, updatedAt: Date.now() };
  await setJSON(STATE_KEY, next);
  // Debounced copy to the member's account so marks follow them to a new phone.
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => pushBibleState(next), 1500);
  return next;
}

function cloudRef() {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  const uid = authInstance()?.currentUser?.uid;
  if (!mod || !db || !uid) return null;
  return { mod, ref: mod.doc(db, "users", uid, "bible", "state") };
}

async function pushBibleState(state: LocalBibleState): Promise<void> {
  const c = cloudRef();
  if (!c) return;
  try {
    const { bookmarks, highlights, updatedAt } = state;
    await c.mod.setDoc(c.ref, { bookmarks, highlights, updatedAt });
  } catch {
    /* offline */
  }
}

export async function syncBibleState() {
  const c = cloudRef();
  if (!c) return;
  try {
    const snap = await c.mod.getDoc(c.ref);
    const local = await getBibleState();
    const remote = snap.exists() ? (snap.data() as BibleState | undefined) : null;
    if (remote && (remote.updatedAt || 0) > (local.updatedAt || 0)) {
      await setJSON(STATE_KEY, { ...local, bookmarks: remote.bookmarks || {}, highlights: remote.highlights || {}, updatedAt: remote.updatedAt });
    } else if (local.updatedAt) {
      await pushBibleState(local);
    }
  } catch {
    /* offline */
  }
}
