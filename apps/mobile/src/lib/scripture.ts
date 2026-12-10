// Study helpers for the Bible reader:
//  • Commentaries — classic public-domain commentaries, verse by verse.
//  • Cross references — verses that speak about the same thing (OpenBible.info,
//    344,000 references ranked by how many readers found them helpful).
//  • Licensed translations — NKJV, AMPC, TPT, NLT, MSG, ESV (and NIV, NASB).
//
// Commentaries and cross references come from the Free Use Bible API
// (bible.helloao.org: no key, no limits, caching allowed). Each chapter is
// fetched the first time it's opened and then kept on the phone.
import { getJSON, setJSON } from "./storage";
import { BIBLE_LICENCES } from "../config";

export interface CommentaryInfo { id: string; name: string; short: string; about: string }
export interface CommentaryNote { from: number; text: string[] }
export interface CommentaryResult { from: number; to: number | null; open: boolean; text: string[]; focus: string[] }
export interface CrossRef { b: number; c: number; v: number; v2: number | null; score: number }
export type LicensedId = "NKJV" | "AMPC" | "TPT" | "NLT" | "MSG" | "ESV" | "NIV" | "NASB";
export type LicenceProvider = "esv" | "nlt" | "apibible" | "youversion";
export interface LicensedInfo { name: string; owner: string; youversion: number; provider: "esv" | "nlt" | "apibible"; copyright: string }
export interface LicensedChapter { verses: string[]; copyright: string }

// USFM book codes, index = book id - 1.
export const USFM: string[] = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO",
  "ECC", "SNG", "ISA", "JER", "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL",
  "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB",
  "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
];
const BOOK_OF: Record<string, number> = Object.fromEntries(USFM.map((c, i) => [c, i + 1]));
const API = "https://bible.helloao.org/api";

async function cachedJSON<T>(key: string, url: string, map: (j: any) => T): Promise<T> {
  const hit = await getJSON<T>(key);
  if (hit) return hit;
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status === 404 ? "none" : "offline");
  const data = map(await res.json());
  setJSON(key, data);
  return data;
}

// ── Commentaries ─────────────────────────────────────────────────────────────
export const COMMENTARIES: CommentaryInfo[] = [
  { id: "jamieson-fausset-brown", name: "Jamieson, Fausset & Brown", short: "JFB", about: "Short, clear notes on almost every verse (1871)." },
  { id: "barnes", name: "Albert Barnes", short: "Barnes", about: "Plain-language notes on each verse, written for Bible teachers (1830s)." },
  { id: "adam-clarke", name: "Adam Clarke", short: "Clarke", about: "Detailed notes on words, history and meaning (1810–1826)." },
  { id: "matthew-henry", name: "Matthew Henry", short: "Henry", about: "Warm, practical and devotional (1706). Writes on whole passages, so the parts about your verse come first." },
];

// { notes: [{ from, text: [paragraphs] }] } sorted by verse.
async function commentaryChapter(id: string, b: number, c: number): Promise<{ notes: CommentaryNote[] }> {
  return cachedJSON(`zion.comm.${id}.${b}.${c}`, `${API}/c/${id}/${USFM[b - 1]}/${c}.json`, (j) => ({
    notes: (j?.chapter?.content || [])
      .filter((x: any) => x && x.type === "verse" && x.number)
      .map((x: any) => ({
        from: Number(x.number),
        text: (Array.isArray(x.content) ? x.content : [x.content])
          .map((s: any) => (typeof s === "string" ? s : s?.text || ""))
          .join("\n")
          .split(/\n+/)
          .map((s: string) => s.trim())
          .filter(Boolean),
      }))
      .sort((a: CommentaryNote, z: CommentaryNote) => a.from - z.from),
  }));
}

// The note that covers verse v. Older commentaries often write one note for
// a group of verses, placed at its first verse; we show "On verses 1–8".
export async function commentaryFor(id: string, b: number, c: number, v: number): Promise<CommentaryResult | null> {
  const { notes } = await commentaryChapter(id, b, c);
  if (!notes.length) return null;
  let i = -1;
  notes.forEach((n, k) => { if (n.from <= v) i = k; });
  if (i < 0) return null;
  const n = notes[i];
  const to = notes[i + 1] ? notes[i + 1].from - 1 : null;
  // A note on a whole passage: pick out the paragraphs that mention this verse ("v. 16", "ver. 16").
  const mentions = new RegExp(`\\b(v|vv|vs|ver|verse|verses)\\.?\\s*(\\d+\\s*(,|-|–|and)\\s*)*${v}\\b`, "i");
  const focus = (to || 999) > n.from ? n.text.filter((p) => mentions.test(p)) : [];
  return { from: n.from, to: to && to !== n.from ? to : n.from === v ? v : to, open: !notes[i + 1], text: n.text, focus };
}

// ── Cross references ─────────────────────────────────────────────────────────
async function crossRefChapter(b: number, c: number): Promise<Record<number, CrossRef[]>> {
  return cachedJSON(`zion.xref.${b}.${c}`, `${API}/d/open-cross-ref/${USFM[b - 1]}/${c}.json`, (j) => {
    const out: Record<number, CrossRef[]> = {};
    (j?.chapter?.content || []).forEach((row: any) => {
      out[row.verse] = (row.references || []).slice(0, 25).map((r: any): CrossRef => ({
        b: BOOK_OF[r.book], c: r.chapter, v: r.verse, v2: r.endVerse || null, score: r.score || 0,
      })).filter((r: CrossRef) => r.b);
    });
    return out;
  });
}

// References for one or more verses of a chapter, best first, no repeats.
export async function crossRefsFor(b: number, c: number, verses: number[], limit = 20): Promise<CrossRef[]> {
  const map = await crossRefChapter(b, c);
  const seen = new Set();
  return verses
    .flatMap((v) => map[v] || [])
    .sort((x, y) => y.score - x.score)
    .filter((r) => {
      const k = `${r.b}:${r.c}:${r.v}`;
      if (seen.has(k) || (r.b === b && r.c === c && verses.includes(r.v))) return false;
      seen.add(k);
      return true;
    })
    .slice(0, limit);
}

// ── Licensed translations ────────────────────────────────────────────────────
// These belong to their publishers. They're read live from a licensed
// provider once Zion has a key (see BIBLE-TRANSLATIONS.md) and are never
// stored on the phone (ESV allows at most 500 verses to be kept). Until then,
// the app shows KJV and a button that opens the same chapter in that
// translation on Bible.com (YouVersion), which members can read for free.
export const LICENSED: Record<LicensedId, LicensedInfo> = {
  NKJV: { name: "New King James Version", owner: "Thomas Nelson", youversion: 114, provider: "apibible", copyright: "Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved." },
  AMPC: { name: "Amplified Bible, Classic Edition", owner: "The Lockman Foundation", youversion: 8, provider: "apibible", copyright: "Scripture taken from the Amplified® Bible, Classic Edition, Copyright © 1954, 1958, 1962, 1964, 1965, 1987 by The Lockman Foundation. Used by permission. www.lockman.org" },
  TPT: { name: "The Passion Translation", owner: "BroadStreet Publishing", youversion: 1849, provider: "apibible", copyright: "Scripture quotations marked TPT are from The Passion Translation®. Copyright © 2017, 2018, 2020 by Passion & Fire Ministries, Inc. Used by permission. All rights reserved. ThePassionTranslation.com." },
  NLT: { name: "New Living Translation", owner: "Tyndale House", youversion: 116, provider: "nlt", copyright: "Scripture quotations are taken from the Holy Bible, New Living Translation, copyright © 1996, 2004, 2015 by Tyndale House Foundation. Used by permission of Tyndale House Publishers, Carol Stream, Illinois 60188. All rights reserved." },
  MSG: { name: "The Message", owner: "NavPress", youversion: 97, provider: "apibible", copyright: "Scripture taken from THE MESSAGE, copyright © 1993, 2002, 2018 by Eugene H. Peterson. Used by permission of NavPress. All rights reserved. Represented by Tyndale House Publishers, Inc." },
  ESV: { name: "English Standard Version", owner: "Crossway", youversion: 59, provider: "esv", copyright: "Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. www.esv.org" },
  NIV: { name: "New International Version", owner: "Biblica", youversion: 111, provider: "apibible", copyright: "Scripture quotations taken from The Holy Bible, New International Version® NIV®. Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.™ Used by permission. All rights reserved worldwide." },
  NASB: { name: "New American Standard Bible", owner: "The Lockman Foundation", youversion: 100, provider: "apibible", copyright: "Scripture quotations taken from the (NASB®) New American Standard Bible®, Copyright © 1960, 1971, 1977, 1995 by The Lockman Foundation. Used by permission. All rights reserved. www.lockman.org" },
};

// "[1] In the beginning… [2] And the earth…" → ["In the beginning…", …]
function splitNumbered(text: unknown): string[] {
  const out: string[] = [];
  String(text || "").split(/\[(\d+)\]/).forEach((part, i, arr) => {
    if (i % 2 === 1) out[Number(part) - 1] = (arr[i + 1] || "").replace(/\s+/g, " ").trim();
  });
  return out.map((x) => x || "");
}
const stripTags = (h: unknown): string => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/&#8220;|&ldquo;/g, "“").replace(/&#8221;|&rdquo;/g, "”").replace(/\s+/g, " ").trim();

// Which service will serve this translation? A publisher's own key comes
// first (ESV → Crossway, NLT → Tyndale, others → API.Bible), then the
// YouVersion Platform key, which covers many versions with one licence.
export const isLicensedId = (t: string | null | undefined): t is LicensedId => !!t && Object.prototype.hasOwnProperty.call(LICENSED, t);

export function providerFor(t: string): LicenceProvider | null {
  if (!isLicensedId(t)) return null;
  const L = LICENSED[t];
  if (!L) return null;
  const k = BIBLE_LICENCES;
  if (L.provider === "esv" && k.esvKey) return "esv";
  if (L.provider === "nlt" && k.nltKey) return "nlt";
  if (k.apiBibleKey && k.apiBibleIds?.[t]) return "apibible";
  if (k.youversionKey) return "youversion";
  return null;
}
export function isLicensed(t: string): boolean {
  return !!providerFor(t);
}

// ── YouVersion Platform (https://developers.youversion.com) ────────────────
const YV = "https://api.youversion.com/v1";
let yvIds: Record<string, number | string> | null = null; // { NKJV: 114, … } that this App Key can read
async function youVersionIds(): Promise<Record<string, number | string>> {
  const k = BIBLE_LICENCES;
  const fixed = Object.fromEntries(Object.entries(k.youversionIds || {}).filter(([, v]) => v));
  const known = Object.fromEntries(Object.entries(LICENSED).map(([t, L]) => [t, L.youversion]));
  if (yvIds) return { ...known, ...yvIds, ...fixed };
  const found: Record<string, number | string> = {};
  try {
    let token = "";
    for (let page = 0; page < 5; page++) {
      const res = await fetch(`${YV}/bibles?language_ranges[]=en&page_size=99${token ? `&page_token=${encodeURIComponent(token)}` : ""}`, { headers: { "X-YVP-App-Key": k.youversionKey } });
      if (!res.ok) break;
      const j = await res.json();
      for (const b of (j.data || []) as any[]) {
        const ab = String(b.abbreviation || "").toUpperCase().replace(/[^A-Z]/g, "");
        if (isLicensedId(ab) && !found[ab]) found[ab] = b.id;
      }
      token = j.next_page_token;
      if (!token) break;
    }
  } catch { /* offline */ }
  yvIds = found;
  return { ...known, ...found, ...fixed };
}
// Chapter HTML → verses, using the verse markers (data-usfm="JHN.3.16").
function versesFromHtml(html: string, usfm: string, c: number): string[] {
  const out: string[] = [];
  const re = new RegExp(`data-usfm="${usfm}\\.${c}\\.(\\d+)"`, "g");
  const marks: { v: number; at: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) marks.push({ v: Number(m[1]), at: m.index });
  marks.forEach((mk, i) => {
    const chunk = html.slice(mk.at, i + 1 < marks.length ? marks[i + 1].at : html.length);
    const body = chunk.replace(/^[^>]*>/, "").replace(/<span[^>]*class="[^"]*\b(label|note|heading)[^"]*"[^>]*>[\s\S]*?<\/span>/g, " ");
    out[mk.v - 1] = ((out[mk.v - 1] || "") + " " + stripTags(body)).trim();
  });
  return Array.from(out, (x) => x || "");
}
async function youVersionChapter(t: LicensedId, b: number, c: number, verseCount: number): Promise<LicensedChapter> {
  const k = BIBLE_LICENCES;
  const ids = await youVersionIds();
  const id = ids[t];
  if (!id) throw new Error("not on this key");
  const usfm = USFM[b - 1];
  const H = { headers: { "X-YVP-App-Key": k.youversionKey } };
  let verses: string[] = [];
  const res = await fetch(`${YV}/bibles/${id}/passages/${usfm}.${c}?format=html&include_headings=false&include_notes=false`, H);
  if (res.status === 401 || res.status === 403) throw new Error("licence");
  if (res.ok) verses = versesFromHtml((await res.json())?.content || "", usfm, c);
  // Fallback: one verse at a time (plain text), a few at once.
  if (verses.filter(Boolean).length < Math.max(1, (verseCount || 0) * 0.6)) {
    verses = new Array(verseCount || 0).fill("");
    for (let i = 0; i < verses.length; i += 6) {
      await Promise.all(verses.slice(i, i + 6).map(async (_, j) => {
        const v = i + j + 1;
        try {
          const r = await fetch(`${YV}/bibles/${id}/passages/${usfm}.${c}.${v}`, H);
          if (r.ok) verses[v - 1] = String((await r.json())?.content || "").replace(/\s+/g, " ").trim();
        } catch { /* leave blank */ }
      }));
    }
  }
  let copyright: string = LICENSED[t].copyright;
  try {
    const meta = await fetch(`${YV}/bibles/${id}`, H);
    if (meta.ok) { const j = await meta.json(); copyright = j.copyright || j.promotional_content || copyright; }
  } catch { /* keep the publisher's line */ }
  return { verses, copyright: stripTags(copyright) };
}


const mem = new Map<string, LicensedChapter>(); // licensed chapters live in memory only
export async function licensedChapter(t: string, b: number, c: number, bookName: string, verseCount: number): Promise<LicensedChapter> {
  if (!isLicensedId(t)) throw new Error("not licensed");
  const key = `${t}:${b}:${c}`;
  if (mem.has(key)) return mem.get(key)!;
  const L = LICENSED[t];
  const k = BIBLE_LICENCES;
  const via = providerFor(t);
  let verses: string[] = [];
  let copyright: string = L.copyright;
  if (via === "youversion") {
    const r = await youVersionChapter(t, b, c, verseCount);
    verses = r.verses; copyright = r.copyright;
  } else if (via === "esv") {
    const q = encodeURIComponent(`${bookName} ${c}`);
    const res = await fetch(`https://api.esv.org/v3/passage/text/?q=${q}&include-passage-references=false&include-verse-numbers=true&include-first-verse-numbers=true&include-footnotes=false&include-headings=false&include-short-copyright=false&include-selahs=true&indent-poetry=false`, { headers: { Authorization: `Token ${k.esvKey}` } });
    if (!res.ok) throw new Error("licence");
    verses = splitNumbered((await res.json())?.passages?.[0]);
  } else if (via === "nlt") {
    const res = await fetch(`https://api.nlt.to/api/passages?ref=${encodeURIComponent(`${bookName.replace(/\s+/g, "")}.${c}`)}&version=NLT&key=${encodeURIComponent(k.nltKey)}`);
    if (!res.ok) throw new Error("licence");
    const html = await res.text();
    // Each verse is wrapped in <verse_export … vn="N">…</verse_export>.
    const re = /<verse_export[^>]*\bvn="(\d+)"[^>]*>([\s\S]*?)<\/verse_export>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) verses[Number(m[1]) - 1] = stripTags(m[2].replace(/<span class="vn">\d+<\/span>/g, "").replace(/<a class="a-tn">[\s\S]*?<\/a>|<span class="tn">[\s\S]*?<\/span>/g, ""));
    verses = Array.from(verses, (x) => x || "");
  } else {
    const id = k.apiBibleIds?.[t];
    const base = k.apiBibleBase || "https://rest.api.bible/v1";
    const res = await fetch(`${base}/bibles/${id}/chapters/${USFM[b - 1]}.${c}?content-type=text&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false`, { headers: { "api-key": k.apiBibleKey } });
    if (!res.ok) throw new Error("licence");
    verses = splitNumbered((await res.json())?.data?.content);
  }
  if (!verses.filter(Boolean).length) throw new Error("empty");
  const out = { verses, copyright };
  mem.set(key, out);
  if (mem.size > 12) mem.delete(mem.keys().next().value as string); // keep well under 500 verses
  return out;
}
