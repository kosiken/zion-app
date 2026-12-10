// Content layer — everything the church team posts from the Zion Admin
// dashboard (devotionals, updates, sermons, events, scriptures, settings).
//
// Source of truth: Cloud Firestore, read through Firestore's public REST API.
// Using REST (not the native SDK) means content loads before sign-in, in the
// web preview, and in builds without native Firebase. Only items marked
// `published: true` are readable (enforced by firestore.rules).
//
// Order of preference: live Firestore → last good copy on this phone → the
// starter content bundled in src/data/seed.js. The app never shows a blank
// screen because the network is down.
import { CONTENT, CHURCH, GIVING, NOTIFY, BIBLE_LICENCES } from "../config";
import {
  seedDevotionals,
  seedVerses,
  seedUpdates,
  seedSermons,
  seedEvents,
} from "../data/seed";
import { getJSON, setJSON, KEYS } from "./storage";
import { dayOfYear, todayKey } from "./dates";
import type { BibleLicences, ChurchConfig, GivingConfig, NotifyConfig } from "../config";
import type {
  AppSettingsDoc,
  DevotionalItem,
  EventItem,
  SermonItem,
  UpdateItem,
  VerseItem,
} from "../types";

export type { AppSettingsDoc, DevotionalItem, EventItem, SermonItem, UpdateItem, VerseItem };

export type ContentSource = "live" | "cache" | "starter";

/** Everything loadContent() returns (also the shape cached at KEYS.contentCache). */
export interface ContentBundle {
  devotionals: DevotionalItem[];
  verses: VerseItem[];
  updates: UpdateItem[];
  sermons: SermonItem[];
  events: EventItem[];
  settings: AppSettingsDoc | null;
  connected: boolean;
  source: ContentSource;
  /** ISO timestamp. */
  fetchedAt: string;
}

/** A Firestore REST typed value ({stringValue: "x"}, {mapValue: {...}}, ...). */
type RestValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: RestValue[] };
  mapValue?: { fields?: RestFields };
};
type RestFields = Record<string, RestValue>;
interface RestDoc {
  name?: string;
  fields?: RestFields;
}
type Plain = string | number | boolean | null | Plain[] | { [k: string]: Plain };

// ── Firestore REST helpers ──────────────────────────────────────────────────
function baseUrl() {
  const pid = CONTENT.firebaseProjectId;
  if (!pid) return null;
  const host = CONTENT.firestoreEmulatorHost
    ? `http://${CONTENT.firestoreEmulatorHost}`
    : "https://firestore.googleapis.com";
  return `${host}/v1/projects/${pid}/databases/(default)/documents`;
}

// Firestore REST returns typed values ({stringValue: "x"}); unwrap them.
function fromValue(v: RestValue | null | undefined): Plain {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue as string;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue as number;
  if ("booleanValue" in v) return v.booleanValue as boolean;
  if ("timestampValue" in v) return v.timestampValue as string;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue!.values || []).map(fromValue);
  if ("mapValue" in v) return fromFields(v.mapValue!.fields || {});
  return null;
}
function fromFields(fields: RestFields | undefined): { [k: string]: Plain } {
  const o: { [k: string]: Plain } = {};
  for (const k of Object.keys(fields || {})) o[k] = fromValue(fields![k]);
  return o;
}
function docToObject(doc: RestDoc): { [k: string]: Plain } & { id: string } {
  const o = fromFields(doc.fields) as { [k: string]: Plain } & { id: string };
  o.id = String(doc.name || "").split("/").pop() as string;
  return o;
}

async function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => (t = setTimeout(() => rej(new Error("timeout")), ms)));
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(t);
  }
}

// Query a collection for published items (the rules only allow that query).
// The REST rows are trusted to match the collection model (validated by the dashboard).
async function fetchPublished<T>(collection: string, limit = 200): Promise<T[] | null> {
  const base = baseUrl();
  if (!base) return null;
  try {
    const res = await withTimeout(
      fetch(`${base}:runQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: collection }],
            where: {
              fieldFilter: {
                field: { fieldPath: "published" },
                op: "EQUAL",
                value: { booleanValue: true },
              },
            },
            limit,
          },
        }),
      })
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { document?: RestDoc }[];
    return rows.filter((r) => r.document).map((r) => docToObject(r.document as RestDoc) as unknown as T);
  } catch {
    return null;
  }
}

export async function fetchDoc<T>(path: string): Promise<T | null> {
  const base = baseUrl();
  if (!base) return null;
  try {
    const res = await withTimeout(fetch(`${base}/${path}`));
    if (!res.ok) return null;
    return docToObject((await res.json()) as RestDoc) as unknown as T;
  } catch {
    return null;
  }
}

// ── Settings (links, giving, notification text) ────────────────────────────
// Admin-edited settings are merged INTO the config objects, so every screen
// that reads CHURCH / GIVING / NOTIFY picks up the dashboard's values.
const DEFAULTS: { church: ChurchConfig; giving: GivingConfig; notify: NotifyConfig; bible: BibleLicences } = {
  church: { ...CHURCH },
  giving: { ...GIVING },
  notify: { ...NOTIFY },
  bible: JSON.parse(JSON.stringify(BIBLE_LICENCES)) as BibleLicences,
};

export function applySettings(s: AppSettingsDoc | null | undefined): void {
  if (!s) return;
  const pick = (src: object, keys: string[]) => {
    const rec = src as Record<string, unknown>;
    return Object.fromEntries(keys.filter((k) => rec[k] !== undefined && rec[k] !== "" && rec[k] !== null).map((k) => [k, rec[k]]));
  };
  Object.assign(CHURCH, DEFAULTS.church, pick(s, Object.keys(DEFAULTS.church)));
  if (s.giving) Object.assign(GIVING, DEFAULTS.giving, pick(s.giving, Object.keys(DEFAULTS.giving)));
  if (s.notify) Object.assign(NOTIFY, DEFAULTS.notify, pick(s.notify, Object.keys(DEFAULTS.notify)));
  if (s.bible) {
    const b = s.bible;
    Object.assign(BIBLE_LICENCES, DEFAULTS.bible, pick(b, ["youversionKey", "esvKey", "nltKey", "apiBibleKey", "apiBibleBase"]));
    BIBLE_LICENCES.apiBibleIds = { ...DEFAULTS.bible.apiBibleIds, ...(pick(b.apiBibleIds || {}, Object.keys(b.apiBibleIds || {})) as Record<string, string>) };
    BIBLE_LICENCES.youversionIds = { ...(pick(b.youversionIds || {}, Object.keys(b.youversionIds || {})) as Record<string, number | string>) };
  }
}

// Call once at app start: makes the last-known settings live immediately.
export async function applyCachedSettings() {
  const cached = (await getJSON<Partial<ContentBundle>>(KEYS.contentCache)) || {};
  applySettings(cached.settings);
}

// ── Load everything ─────────────────────────────────────────────────────────
const today = () => todayKey();
const notFuture = (d: { date?: string }) => !d.date || String(d.date) <= today();
const byDateDesc = (a: { date?: string }, b: { date?: string }) => String(b.date || "").localeCompare(String(a.date || ""));

let inflight: Promise<ContentBundle> | null = null;
let memo: { at: number; content: ContentBundle } | null = null;

// Loads all content. Cheap to call from every screen: concurrent calls share
// one request, and results are memoised for 2 minutes.
export async function loadContent({ force = false }: { force?: boolean } = {}): Promise<ContentBundle> {
  if (!force && memo && Date.now() - memo.at < 120000) return memo.content;
  if (inflight) return inflight;
  inflight = (async () => {
    const cached = (await getJSON<Partial<ContentBundle>>(KEYS.contentCache)) || {};
    const [devs, verses, updates, sermons, events, settings] = await Promise.all([
      fetchPublished<DevotionalItem>("devotionals", 400),
      fetchPublished<VerseItem>("verses", 400),
      fetchPublished<UpdateItem>("updates", 100),
      fetchPublished<SermonItem>("sermons", 100),
      fetchPublished<EventItem>("events", 100),
      fetchDoc<AppSettingsDoc>("settings/app"),
    ]);
    // Once the dashboard is connected (a fetch succeeded, even if empty), show
    // exactly what the team published — never the old starter items. Starter
    // content is only for builds with no dashboard yet. Devotionals and verses
    // still fall back to the evergreen starters inside their pickers.
    const ok = (list: unknown[] | null): list is unknown[] => Array.isArray(list);
    const connected = [devs, verses, updates, sermons, events].some(ok);
    const pick = <T,>(list: T[] | null, cachedList: T[] | undefined, seed: T[]): T[] =>
      ok(list) ? list : cachedList || (connected || cached.connected ? [] : seed);

    const content: ContentBundle = {
      // Keep future-dated devotionals in the cache so tomorrow's 6 AM
      // notification can name tomorrow's devotional.
      devotionals: pick(devs, cached.devotionals, seedDevotionals),
      verses: pick(verses, cached.verses, seedVerses),
      updates: pick(updates, cached.updates, seedUpdates).filter(notFuture).sort(byDateDesc),
      sermons: pick(sermons, cached.sermons, seedSermons).filter(notFuture).sort(byDateDesc),
      events: pick(events, cached.events, seedEvents),
      settings: settings || cached.settings || null,
      connected: connected || !!cached.connected,
      source: connected ? "live" : cached.fetchedAt ? "cache" : "starter",
      fetchedAt: new Date().toISOString(),
    };
    applySettings(content.settings);
    await setJSON(KEYS.contentCache, content);
    memo = { at: Date.now(), content };
    return content;
  })();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

// ── Pickers ─────────────────────────────────────────────────────────────────
// The devotional for a given day: an entry dated that day wins; otherwise an
// evergreen (undated) one rotates by day of year so there's always a word.
export function devotionalFor(devotionals: DevotionalItem[] | null | undefined, dateKey: string = todayKey()): DevotionalItem {
  devotionals = devotionals || [];
  const dated = devotionals.find((d) => String(d.date || "").trim() === dateKey);
  if (dated) return dated;
  const evergreen = devotionals.filter((d) => !String(d.date || "").trim());
  const pool = evergreen.length ? evergreen : seedDevotionals;
  const [y, m, dd] = dateKey.split("-").map(Number);
  return pool[dayOfYear(new Date(y, m - 1, dd)) % pool.length];
}

export function todaysDevotional(devotionals: DevotionalItem[] | null | undefined): DevotionalItem {
  return devotionalFor(devotionals, todayKey());
}

// Rotating scripture bank: changes every few hours, never the same twice in a row.
export function verseOfMoment(verses: VerseItem[] | null | undefined, salt = 0): VerseItem {
  const list = verses && verses.length ? verses : seedVerses;
  const slot = Math.floor(new Date().getHours() / 6); // 4 slots a day
  const idx = (dayOfYear() * 4 + slot + salt) % list.length;
  return list[idx];
}

// Upcoming events first (soonest first), then recent past ones.
export function upcomingEvents(events: EventItem[] | null | undefined): EventItem[] {
  const t = todayKey();
  const list = events || [];
  const up = list.filter((e) => String(e.endDate || e.date || "") >= t).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return up;
}

// ~200 words a minute, rounded up, at least 1.
export function readingMinutes(dev: DevotionalItem | null | undefined): number {
  if (!dev) return 1;
  const words = [dev.verse, dev.body, dev.confession, dev.prayer].join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
