// Pure leaderboard helpers (no Firebase), shared by leaderboard.native.ts / leaderboard.web.ts.
import { getJSON, setJSON, KEYS } from "./storage";
import { toMillis, type DocData } from "./firebase-shared";
import type { Leaderboard, LeaderboardCycle, LeaderboardResult, LeaderboardRow } from "../types";

export const TOP = 50;
export const LEADERBOARD_TIMEOUT_MS = 10000;
export const LEADERBOARD_TIMEOUT_MESSAGE = "Leaderboard request timed out";

export function toCycle(id: string, data: DocData): LeaderboardCycle | null {
  const startAt = toMillis(data.startAt);
  const endAt = toMillis(data.endAt);
  if (startAt == null || endAt == null) return null;
  const title = typeof data.title === "string" && data.title.trim() ? data.title.trim() : "Leaderboard";
  return { id, title, startAt, endAt };
}

// Earliest-starting active cycle among those not yet ended.
export function pickActive(cycles: (LeaderboardCycle | null)[], nowMs: number): LeaderboardCycle | undefined {
  return cycles
    .filter((c): c is LeaderboardCycle => c !== null && c.startAt <= nowMs)
    .sort((a, b) => a.startAt - b.startAt)[0];
}

export const points = (data: DocData): number => (typeof data.points === "number" ? data.points : 0);

export function toRow(uid: string, data: DocData, rank: number, myUid: string | undefined): LeaderboardRow {
  return {
    uid,
    name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : "Anonymous",
    photo: typeof data.photo === "string" && data.photo ? data.photo : null,
    points: points(data),
    rank,
    isMe: uid === myUid,
  };
}

// Ties share a rank (standard competition ranking), matching the count query.
export function rankRows(docs: { id: string; data: DocData }[], myUid: string | undefined): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  docs.forEach((item, i) => {
    const prev = rows[i - 1];
    const p = points(item.data);
    const rank = prev && prev.points === p ? prev.rank : i + 1;
    rows.push(toRow(item.id, item.data, rank, myUid));
  });
  return rows;
}

export async function loadWith(fetchBoard: () => Promise<Leaderboard | null>): Promise<LeaderboardResult> {
  try {
    const board = await fetchBoard();
    if (!board) return { kind: "none" };
    await setJSON(KEYS.leaderboard, board);
    return { kind: "board", board, stale: false };
  } catch {
    const cached = await getJSON(KEYS.leaderboard);
    if (cached) return { kind: "board", board: cached, stale: true };
    return { kind: "error", message: "Couldn't load the leaderboard. Check your connection." };
  }
}
