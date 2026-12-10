// Shared leaderboard — backed by Cloud Firestore (replaces the Google Apps
// Script / Google Sheet endpoint).
//
// Model (mirrors the old sheet's visible behavior):
//   leaderboard/{uid}  ->  { uid, name, points, streak, updatedAt }
//   read: order by points desc, limit 100, ranks computed client-side.
//   write: owner-only (enforced by Firestore rules); the doc ID is the UID so
//          each account owns exactly one row even when the name changes.
//
// IMPORTANT: scores are awarded on-device, so they are client-writable and must
// be treated as UNVERIFIED. Rules restrict writes to the owner; they cannot
// prove a score is genuine. Do not call official prize winners from these rows
// until score writes are moved to trusted server code. See firestore.rules and
// the security section of FIREBASE-SETUP.md.
import {
  getFirestoreModule,
  firestoreInstance,
  isFirebaseConfigured,
} from "./firebase";
import { getJSON, setJSON, KEYS } from "./storage";
import { monthKey, summary } from "./streaks";
import { LEADERBOARD } from "../config";
import type { Firestore, FirestoreModule } from "./firebase";
import type { LocalProfile } from "./profile";
import { demoLeaderboard, screenshotMode } from "./screenshots";
import type { LeaderboardRow } from "@zion/models";

export type { LeaderboardRow };
export type LeaderboardPeriod = "month" | "all";
export type LeaderboardState = "ok" | "empty" | "offline" | "unconfigured" | "signedout";

/** One ranked row as shown on the leaderboard screen. */
export interface LeaderboardEntry {
  uid: string | null;
  name: string;
  points: number;
  streak: number;
  isMe: boolean;
  photo?: string | null;
  rank?: number;
}
export interface LeaderboardResult {
  rows: LeaderboardEntry[];
  myRank: number | null;
  prizeNote: string;
  shared: boolean;
  /** Scores are client-written; always true. */
  unverified: boolean;
  state: LeaderboardState;
}

const COLLECTION = "leaderboard";

function fs(): { mod: FirestoreModule; db: Firestore } | null {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  if (!mod || !db) return null;
  return { mod, db };
}

async function myIdentity(): Promise<{ uid: string | null; name: string; photo: string | null }> {
  const profile = (await getJSON<LocalProfile>(KEYS.profile)) || {};
  return { uid: profile.id || null, name: profile.name || "You", photo: profile.photo || null };
}

export async function getProfileName(): Promise<string> {
  const p = (await getJSON<LocalProfile>(KEYS.profile)) || {};
  return p.name || "You";
}

// Upsert my current score into Firestore. Safe no-op when unconfigured/signed
// out. De-duplicates concurrent calls within a short window.
let _lastSyncAt = 0;
export async function syncMyScore(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const ctx = fs();
  if (!ctx) return;
  const { uid, name } = await myIdentity();
  if (!uid) return; // not signed in yet

  // Collapse bursts (several habit marks in a row) into one write.
  const now = Date.now();
  if (now - _lastSyncAt < 800) return;
  _lastSyncAt = now;

  try {
    const s = await summary();
    await ctx.mod.setDoc(
      ctx.mod.doc(ctx.db, COLLECTION, uid),
      {
        uid,
        name: name || "Anonymous",
        points: Number(s.points) || 0,
        streak: Number(s.current) || 0,
        // This month's points live in a per-month field (e.g. mp_202611) so the
        // monthly board can sort on it without a custom index.
        [`mp_${monthKey()}`]: Number(s.monthPoints) || 0,
        updatedAt: ctx.mod.serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    /* offline / permission — the next action will retry */
  }
}

// Returns { rows, myRank, prizeNote, shared, state }.
// state: "ok" | "empty" | "offline" | "unconfigured" | "signedout"
// Never returns fabricated peers.
// period: "month" (default — the prize is monthly) or "all".
export async function getLeaderboard({ period = "month" }: { period?: LeaderboardPeriod } = {}): Promise<LeaderboardResult> {
  const s = await summary();
  const field = period === "month" ? `mp_${monthKey()}` : "points";
  const { uid, name, photo } = await myIdentity();
  const me: LeaderboardEntry = {
    uid,
    name,
    points: period === "month" ? s.monthPoints || 0 : s.points,
    streak: s.current,
    isMe: true,
    photo: photo || null,
  };

  const base = {
    prizeNote: LEADERBOARD.prizeNote,
    shared: true,
    unverified: true,
  };

  if (screenshotMode) {
    return { ...base, rows: demoLeaderboard(), myRank: 3, state: "ok" };
  }
  if (!isFirebaseConfigured()) {
    return { ...base, shared: false, rows: [{ ...me, rank: 1 }], myRank: 1, state: "unconfigured" };
  }
  const ctx = fs();
  if (!ctx) {
    return { ...base, shared: false, rows: [{ ...me, rank: 1 }], myRank: 1, state: "unconfigured" };
  }
  if (!uid) {
    return { ...base, rows: [], myRank: null, state: "signedout" };
  }

  try {
    const q = ctx.mod.query(
      ctx.mod.collection(ctx.db, COLLECTION),
      ctx.mod.orderBy(field, "desc"),
      ctx.mod.limit(100)
    );
    const qs = await ctx.mod.getDocs(q);
    const rows: LeaderboardEntry[] = [];
    qs.forEach((d) => {
      const data = (d.data() || {}) as Partial<LeaderboardRow> & Record<string, unknown>;
      rows.push({
        uid: d.id,
        name: data.name || "Anonymous",
        points: Number(data[field]) || 0,
        streak: Number(data.streak) || 0,
        isMe: d.id === uid,
      });
    });

    // Ensure my row is present even if the write hasn't landed yet.
    if (!rows.some((r) => r.isMe)) {
      rows.push(me);
    } else {
      // Prefer my freshest local numbers for my own row.
      const mine = rows.find((r) => r.isMe)!;
      mine.points = me.points;
      mine.streak = me.streak;
      mine.photo = me.photo;
    }

    rows.sort((a, b) => b.points - a.points);
    rows.forEach((r, i) => (r.rank = i + 1));
    const myRank = rows.find((r) => r.isMe)?.rank || null;
    await setJSON(KEYS.contentCache + ".lbRank." + period, myRank);

    return {
      ...base,
      rows,
      myRank,
      state: rows.length <= 1 ? "empty" : "ok",
    };
  } catch (e) {
    // Offline or permission error — show just me, flagged, no fake peers.
    const cachedRank = await getJSON<number | null>(KEYS.contentCache + ".lbRank." + period, 1);
    return {
      ...base,
      rows: [{ ...me, rank: 1 }],
      myRank: cachedRank || 1,
      state: "offline",
    };
  }
}
