// Store-screenshot mode, for web exports only. Build with EXPO_PUBLIC_ZION_SCREENSHOTS=1
// (see screenshots/capture.cjs). It turns Firebase off, runs as an on-device demo
// member, and shows sample leaderboard / Your Tribe rows so screens aren't empty.
// Never deploy or ship a build made with this flag.
import { Platform } from "react-native";
import type { LeaderboardEntry } from "./leaderboard";

export const screenshotMode = Platform.OS === "web" && process.env.EXPO_PUBLIC_ZION_SCREENSHOTS === "1";

export const DEMO_NAME = "Grace";

/** Sample leaderboard; the demo member (isMe) is third. */
export function demoLeaderboard(): LeaderboardEntry[] {
  const names = ["Tolu A.", "Chidi O.", DEMO_NAME, "Ama K.", "David E.", "Ruth B.", "Samuel I.", "Esther N.", "Joshua M.", "Faith O."];
  const points = [940, 885, 860, 815, 770, 720, 690, 640, 610, 575];
  const streaks = [32, 28, 21, 19, 17, 14, 12, 10, 9, 7];
  return names.map((name, i) => ({
    uid: i === 2 ? "demo" : `demo-${i}`,
    name,
    points: points[i],
    streak: streaks[i],
    isMe: i === 2,
    photo: null,
    rank: i + 1,
  }));
}
