import "server-only";
import type { DocumentData, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "./firebase-admin";

export interface CycleRow {
  id: string;
  title: string;
  startMs: number;
  endMs: number;
}

export interface Standing {
  rank: number;
  uid: string;
  name: string;
  points: number;
  setsPlayed: number;
}

const ms = (v: unknown): number => (v && typeof (v as Timestamp).toMillis === "function" ? (v as Timestamp).toMillis() : 0);

function toRow(id: string, data: DocumentData): CycleRow {
  return { id, title: String(data.title ?? ""), startMs: ms(data.startAt), endMs: ms(data.endAt) };
}

/** All cycles, newest first. */
export async function listCycles(): Promise<CycleRow[]> {
  const snap = await adminDb().collection("leaderboardCycles").orderBy("startAt", "desc").get();
  return snap.docs.map((d) => toRow(d.id, d.data()));
}

export async function loadCycle(id: string): Promise<CycleRow | null> {
  const snap = await adminDb().collection("leaderboardCycles").doc(id).get();
  return snap.exists ? toRow(snap.id, snap.data() ?? {}) : null;
}

/** Full standings (competition ranking: ties share a rank; earlier updatedAt listed first). */
export async function loadStandings(cycleId: string): Promise<Standing[]> {
  const snap = await adminDb().collection("leaderboardCycles").doc(cycleId).collection("entries").get();
  const rows = snap.docs
    .map((d) => {
      const bests = d.get("bests");
      return {
        uid: d.id,
        name: String(d.get("name") ?? ""),
        points: typeof d.get("points") === "number" ? (d.get("points") as number) : 0,
        setsPlayed: bests && typeof bests === "object" ? Object.keys(bests as object).length : 0,
        updated: ms(d.get("updatedAt")),
      };
    })
    .sort((a, b) => b.points - a.points || a.updated - b.updated);
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || rows[i - 1]!.points !== r.points) rank = i + 1;
    return { rank, uid: r.uid, name: r.name, points: r.points, setsPlayed: r.setsPlayed };
  });
}
