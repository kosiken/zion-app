// Shared signature for the platform-split leaderboard.native.ts / leaderboard.web.ts.
import type { LeaderboardResult } from "../types";

export declare const leaderboardSupported: boolean;
export declare function loadLeaderboard(): Promise<LeaderboardResult>;
