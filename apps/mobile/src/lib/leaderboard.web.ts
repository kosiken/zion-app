// Web (Firebase JS SDK) twin of leaderboard.native.ts.
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import type { Firestore } from "firebase/firestore";
import { db as webDb, firebaseConfigured } from "./firebase.web";
import { currentUser } from "./current-user";
import { withTimeout } from "./firebase-shared";
import {
  LEADERBOARD_TIMEOUT_MESSAGE,
  LEADERBOARD_TIMEOUT_MS,
  loadWith,
  pickActive,
  points,
  rankRows,
  TOP,
  toCycle,
  toRow,
} from "./leaderboard.shared";
import type { Leaderboard, LeaderboardCycle, LeaderboardResult } from "../types";

export const leaderboardSupported = firebaseConfigured;

const timed = <T>(promise: Promise<T>) => withTimeout(promise, LEADERBOARD_TIMEOUT_MS, LEADERBOARD_TIMEOUT_MESSAGE);

// Earliest-starting active cycle; else the most recently ended one (final results).
async function findCycle(db: Firestore): Promise<{ cycle: LeaderboardCycle; final: boolean } | null> {
  const nowMs = Date.now();
  const now = Timestamp.fromMillis(nowMs);
  const open = await timed(getDocs(query(collection(db, "leaderboardCycles"), where("endAt", ">", now))));
  const active = pickActive(open.docs.map((item) => toCycle(item.id, item.data())), nowMs);
  if (active) return { cycle: active, final: false };

  const ended = await timed(
    getDocs(query(collection(db, "leaderboardCycles"), where("endAt", "<=", now), orderBy("endAt", "desc"), limit(1))),
  );
  const last = ended.docs[0];
  const cycle = last ? toCycle(last.id, last.data()) : null;
  return cycle ? { cycle, final: true } : null;
}

async function fetchBoard(db: Firestore): Promise<Leaderboard | null> {
  const found = await findCycle(db);
  if (!found) return null;

  const myUid = (await currentUser())?.uid;
  const entries = collection(db, "leaderboardCycles", found.cycle.id, "entries");
  const top = await timed(getDocs(query(entries, orderBy("points", "desc"), limit(TOP))));
  const rows = rankRows(top.docs.map((item) => ({ id: item.id, data: item.data() })), myUid);

  let me = rows.find((r) => r.isMe) ?? null;
  if (!me && myUid) {
    const mine = await timed(getDoc(doc(entries, myUid)));
    const data = mine.data();
    if (data) {
      const above = await timed(getCountFromServer(query(entries, where("points", ">", points(data)))));
      me = toRow(myUid, data, above.data().count + 1, myUid);
    }
  }

  return { cycle: found.cycle, final: found.final, rows, me, fetchedAt: Date.now() };
}

export function loadLeaderboard(): Promise<LeaderboardResult> {
  const db = webDb;
  if (!db) return Promise.resolve({ kind: "unsupported" });
  return loadWith(() => fetchBoard(db));
}
