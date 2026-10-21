import { CONTENT } from "../config";
import { seedDevotionals, seedVerses, seedUpdates, seedSermons } from "../data/seed";
import { getJSON, setJSON, KEYS } from "./storage";
import { dayOfYear, todayKey } from "./dates";
import type { Content, Devotional, Sermon, Update, Verse } from "../types";

type CsvRow = Record<string, string>;

// Minimal, robust CSV parser (handles quoted fields, commas, newlines).
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\r") { /* ignore */ }
      else field += c;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function rowsToObjects(rows: string[][]): CsvRow[] {
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  return rows
    .slice(1)
    .filter((r) => r.some((c) => c && c.trim() !== ""))
    .map((r) => {
      const o: CsvRow = {};
      header.forEach((h, i) => (o[h] = (r[i] || "").trim()));
      return o;
    });
}

// Sheet rows are trusted to carry the documented columns for their tab.
async function fetchCsv<T>(url: string): Promise<T[] | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { headers: { "Cache-Control": "no-cache" } });
    if (!res.ok) return null;
    const text = await res.text();
    return rowsToObjects(parseCSV(text)) as unknown as T[];
  } catch {
    return null;
  }
}

// Loads all content: live sheet (if configured) merged with seed, cached offline.
export async function loadContent(): Promise<Content> {
  const cached: Partial<Content> = (await getJSON(KEYS.contentCache)) || {};

  const [devs, verses, updates, sermons] = await Promise.all([
    fetchCsv<Devotional>(CONTENT.devotionalsCsv),
    fetchCsv<Verse>(CONTENT.versesCsv),
    fetchCsv<Update>(CONTENT.updatesCsv),
    fetchCsv<Sermon>(CONTENT.sermonsCsv),
  ]);

  const content: Content = {
    devotionals: devs && devs.length ? devs : cached.devotionals || seedDevotionals,
    verses: verses && verses.length ? verses : cached.verses || seedVerses,
    updates: updates && updates.length ? updates : cached.updates || seedUpdates,
    sermons: sermons && sermons.length ? sermons : cached.sermons || seedSermons,
    fetchedAt: todayKey(),
  };

  await setJSON(KEYS.contentCache, content);
  return content;
}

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
