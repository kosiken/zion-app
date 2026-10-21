/**
 * Copies the mobile app's bundled content (apps/mobile/src/data/seed.ts) and the starter
 * trivia bank into Firestore.
 *
 *   npm run seed --workspace @zion/cms
 *
 * Docs get stable IDs (seed-devotional-001, starter-001, …) and are only created, never
 * overwritten, so rerunning is safe and keeps CMS edits. Content the app already shows is
 * published; trivia arrives as drafts, matching "Import starter bank".
 *
 * Trivia sets: creates trivia-1..trivia-4 (unpublished) if missing, and gives existing
 * starter-NNN questions that lack a setId their starter set (001-010 → trivia-1, 011-020 →
 * trivia-2, 021-030 → trivia-3, 031-039 → trivia-4). Other fields are left untouched.
 * Any set missing `retryable` gets `retryable: true` (leaderboard migration).
 */
import { existsSync, readFileSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, type DocumentData } from "firebase-admin/firestore";
import { seedDevotionals, seedSermons, seedUpdates, seedVerses } from "../../mobile/src/data/seed.ts";

const envFile = new URL("../.env.local", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!projectId || !clientEmail || !privateKey) {
  console.error("Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (apps/cms/.env.local).");
  process.exit(1);
}
const db = getFirestore(initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) }));

interface SeedTrivia {
  id: string;
  q: string;
  options: string[];
  answer: number;
  ref: string;
  difficulty: "easy" | "medium" | "hard";
}

const trivia: SeedTrivia[] = JSON.parse(
  readFileSync(new URL("../src/data/trivia-seed.json", import.meta.url), "utf8"),
);

const pad = (n: number) => String(n + 1).padStart(3, "0");

async function seed(collection: string, docs: { id: string; data: DocumentData }[], published: boolean) {
  const refs = docs.map(({ id }) => db.collection(collection).doc(id));
  const existing = new Set(
    docs.length ? (await db.getAll(...refs)).filter((s) => s.exists).map((s) => s.id) : [],
  );
  const batch = db.batch();
  let created = 0;
  docs.forEach(({ id, data }, i) => {
    if (existing.has(id)) return;
    batch.create(refs[i], { ...data, published, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    created++;
  });
  if (created) await batch.commit();
  console.log(`${collection}: ${created} created, ${existing.size} already there`);
}

const starterSets = [1, 2, 3, 4].map((n) => ({ id: `trivia-${n}`, data: { title: `Trivia${n}`, order: n, retryable: true } }));

/** Leaderboard migration: every set without a boolean `retryable` gets `retryable: true`. */
async function backfillRetryable(): Promise<void> {
  const snap = await db.collection("triviaSets").get();
  const batch = db.batch();
  let updated = 0;
  for (const doc of snap.docs) {
    if (typeof doc.get("retryable") === "boolean") continue;
    batch.update(doc.ref, { retryable: true, updatedAt: FieldValue.serverTimestamp() });
    updated++;
  }
  if (updated) await batch.commit();
  console.log(`triviaSets retryable backfill: ${updated} updated, ${snap.size - updated} already set`);
}

function starterSetId(questionId: string): string | null {
  const m = /^starter-(\d{3})$/.exec(questionId);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 39 ? `trivia-${Math.min(4, Math.ceil(n / 10))}` : null;
}

async function backfillSetIds(): Promise<void> {
  const refs = trivia.map(({ id }) => db.collection("triviaQuestions").doc(id));
  const snaps = await db.getAll(...refs);
  const batch = db.batch();
  let updated = 0;
  let skipped = 0;
  snaps.forEach((snap) => {
    if (!snap.exists) return;
    const current = snap.get("setId");
    const setId = starterSetId(snap.id);
    if ((typeof current === "string" && current) || !setId) {
      skipped++;
      return;
    }
    batch.update(snap.ref, { setId, updatedAt: FieldValue.serverTimestamp() });
    updated++;
  });
  if (updated) await batch.commit();
  console.log(`triviaQuestions setId backfill: ${updated} updated, ${skipped} already had a set`);
}

async function main(): Promise<void> {
  await seed("devotionals", seedDevotionals.map((data, i) => ({ id: `seed-devotional-${pad(i)}`, data: { ...data } })), true);
  await seed("verses", seedVerses.map((data, i) => ({ id: `seed-verse-${pad(i)}`, data: { ...data } })), true);
  await seed("updates", seedUpdates.map((data, i) => ({ id: `seed-update-${pad(i)}`, data: { ...data } })), true);
  await seed("sermons", seedSermons.map((data, i) => ({ id: `seed-sermon-${pad(i)}`, data: { ...data } })), true);
  await seed("triviaSets", starterSets, false);
  await backfillRetryable();
  await backfillSetIds();
  await seed(
    "triviaQuestions",
    trivia.map(({ id, ...data }) => ({ id, data: { ...data, setId: starterSetId(id) } })),
    false,
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
