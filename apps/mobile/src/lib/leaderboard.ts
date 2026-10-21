import { LEADERBOARD } from "../config";
import { getJSON, setJSON, KEYS } from "./storage";
import { summary } from "./streaks";
import type { Leaderboard, LeaderboardRow, Profile } from "../types";

// Simulated peers so the leaderboard feels alive before a shared backend is on.
// These are clearly "sample" names; replace by connecting LEADERBOARD.endpoint.
const SAMPLE_PEERS: LeaderboardRow[] = [
  { name: "Grace O.", points: 540, streak: 21 },
  { name: "David A.", points: 495, streak: 18 },
  { name: "Testimony E.", points: 430, streak: 15 },
  { name: "Favour I.", points: 390, streak: 14 },
  { name: "Daniel M.", points: 355, streak: 12 },
  { name: "Joy U.", points: 300, streak: 10 },
  { name: "Samuel K.", points: 260, streak: 8 },
  { name: "Peace N.", points: 210, streak: 7 },
  { name: "Emmanuel B.", points: 185, streak: 6 },
  { name: "Esther A.", points: 160, streak: 5 },
  { name: "John P.", points: 140, streak: 5 },
  { name: "Blessing O.", points: 120, streak: 4 },
  { name: "Daniella K.", points: 95, streak: 3 },
  { name: "Michael T.", points: 70, streak: 2 },
  { name: "Ruth I.", points: 45, streak: 2 },
  { name: "Caleb N.", points: 25, streak: 1 },
];

export async function getProfileName(): Promise<string> {
  const p: Profile = (await getJSON(KEYS.profile)) || {};
  return p.name || "You";
}

// Push my score to the shared endpoint (if configured). Safe no-op otherwise.
export async function syncMyScore(): Promise<void> {
  if (!LEADERBOARD.endpoint) return;
  try {
    const s = await summary();
    const profile: Profile = (await getJSON(KEYS.profile)) || {};
    const body = new URLSearchParams();
    body.append("id", profile.id || "anon");
    body.append("name", profile.name || "Anonymous");
    body.append("points", String(s.points));
    body.append("streak", String(s.current));
    await fetch(LEADERBOARD.endpoint, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } catch {
    /* ignore */
  }
}

type PeerPayload = { name: string; points?: unknown; streak?: unknown };

// Endpoint rows are untrusted JSON; keep only those with a usable name.
function isPeer(d: unknown): d is PeerPayload {
  return typeof d === "object" && d !== null && "name" in d && typeof d.name === "string" && d.name !== "";
}

// Returns a ranked list including "me", plus my rank.
export async function getLeaderboard(): Promise<Leaderboard> {
  const s = await summary();
  const profile: Profile = (await getJSON(KEYS.profile)) || {};
  const name = profile.name || "You";
  const me: LeaderboardRow = { name, points: s.points, streak: s.current, isMe: true, photo: profile.photo || null };

  let others = SAMPLE_PEERS;

  if (LEADERBOARD.endpoint) {
    try {
      const res = await fetch(LEADERBOARD.endpoint, { method: "GET" });
      if (res.ok) {
        const data: unknown = await res.json();
        if (Array.isArray(data) && data.length) {
          others = data
            .filter(isPeer)
            .map((d) => ({ name: d.name, points: Number(d.points) || 0, streak: Number(d.streak) || 0 }));
        }
      }
    } catch {
      /* fall back to sample */
    }
  }

  const all = [...others.filter((o) => o.name !== name), me].sort((a, b) => b.points - a.points);
  all.forEach((r, i) => (r.rank = i + 1));
  const myRank = all.find((r) => r.isMe)?.rank || all.length;
  await setJSON(`${KEYS.contentCache}.lbRank` as const, myRank);
  return { rows: all, myRank, prizeNote: LEADERBOARD.prizeNote, shared: !!LEADERBOARD.endpoint };
}
