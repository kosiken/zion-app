// Pure content helpers (no Firebase), shared by content.native.ts / content.web.ts.
import { seedDevotionals, seedVerses, seedUpdates, seedSermons } from "../data/seed";
import { getJSON, KEYS } from "./storage";
import { dayOfYear, todayKey } from "./dates";
import { toMillis, type DocData } from "./firebase-shared";
import type { Content, Devotional, Sermon, Update, Verse } from "../types";

export const CONTENT_TIMEOUT_MS = 8000;
export const CONTENT_TIMEOUT_MESSAGE = "Content request timed out";

// Picks today's devotional: prefer an entry dated today; else rotate evergreen by day-of-year.
export function todaysDevotional(devotionals: Devotional[] | null | undefined): Devotional | null {
  if (!devotionals || !devotionals.length) return null;
  const tk = todayKey();
  const dated = devotionals.find((d) => (d.date || "").trim() === tk);
  if (dated) return dated;
  const evergreen = devotionals.filter((d) => !(d.date || "").trim());
  const pool = evergreen.length ? evergreen : devotionals;
  return pool[dayOfYear() % pool.length];
}

export function verseOfMoment(verses: Verse[] | null | undefined, salt = 0): Verse | null {
  if (!verses || !verses.length) return null;
  const idx = (dayOfYear() * 7 + salt) % verses.length;
  return verses[idx];
}

export type ContentDoc = { id: string; data: DocData; created: number };

export function toContentDoc(id: string, data: DocData): ContentDoc {
  return { id, data, created: toMillis(data.createdAt) ?? 0 };
}

const str = (value: unknown): string =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";

// Oldest first, so evergreen day-of-year rotation stays stable as new ones are added.
const byCreated = (a: ContentDoc, b: ContentDoc) => a.created - b.created || a.id.localeCompare(b.id);
const byDateDesc = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date);

export function toDevotionals(docs: ContentDoc[]): Devotional[] {
  return [...docs].sort(byCreated).flatMap(({ data }) => {
    const d: Devotional = {
      date: str(data.date),
      title: str(data.title),
      verse: str(data.verse),
      reference: str(data.reference),
      body: str(data.body),
      prayer: str(data.prayer),
      confession: str(data.confession),
    };
    return d.title && d.body ? [d] : [];
  });
}

export function toVerses(docs: ContentDoc[]): Verse[] {
  return [...docs].sort(byCreated).flatMap(({ data }) => {
    const v: Verse = { text: str(data.text), reference: str(data.reference) };
    return v.text ? [v] : [];
  });
}

export function toUpdates(docs: ContentDoc[]): Update[] {
  return docs
    .flatMap(({ id, data }) => {
      const link = str(data.link);
      const u: Update = {
        id,
        date: str(data.date),
        title: str(data.title),
        category: str(data.category),
        body: str(data.body),
        image: str(data.image),
        ...(link ? { link } : {}),
      };
      return u.title && u.body ? [u] : [];
    })
    .sort(byDateDesc);
}

export function toSermons(docs: ContentDoc[]): Sermon[] {
  return docs
    .flatMap(({ id, data }) => {
      const s: Sermon = {
        id,
        title: str(data.title),
        series: str(data.series),
        speaker: str(data.speaker),
        date: str(data.date),
        youtube: str(data.youtube),
        spotify: str(data.spotify),
        apple: str(data.apple),
        thumb: str(data.thumb),
      };
      return s.title ? [s] : [];
    })
    .sort(byDateDesc);
}

// Cache, then the bundled seed.
export async function fallbackContent(): Promise<Content> {
  const cached: Partial<Content> = (await getJSON(KEYS.contentCache)) || {};
  return {
    devotionals: cached.devotionals?.length ? cached.devotionals : seedDevotionals,
    verses: cached.verses?.length ? cached.verses : seedVerses,
    updates: cached.updates ?? seedUpdates,
    sermons: cached.sermons ?? seedSermons,
    fetchedAt: cached.fetchedAt ?? todayKey(),
  };
}

// Home always needs a devotional and verse, so these fall back to the seed when empty.
export function buildContent(devs: Devotional[], verses: Verse[], updates: Update[], sermons: Sermon[]): Content {
  return {
    devotionals: devs.length ? devs : seedDevotionals,
    verses: verses.length ? verses : seedVerses,
    updates,
    sermons,
    fetchedAt: todayKey(),
  };
}
