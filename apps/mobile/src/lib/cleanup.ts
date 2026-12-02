// Per-account local data. The app caches each member's progress on the device
// (AsyncStorage on native, localStorage on web). When someone signs out, or a
// different account signs in on the same device, that data must be wiped so it
// isn't shown to, or uploaded under, the next account (e.g. the leaderboard
// sync sends whatever points are on the device).
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getStr, KEYS, setStr } from "./storage";

/**
 * Everything tied to one member. Device-level settings are deliberately NOT here:
 * theme (zion.theme), reminder settings/schedule (KEYS.settings, KEYS.reminders)
 * and the public content cache (KEYS.contentCache).
 */
export const USER_DATA_KEYS: readonly string[] = [
  KEYS.profile,
  KEYS.streaks,
  KEYS.completions,
  KEYS.points,
  KEYS.readDevotionals,
  KEYS.gameHigh,
  KEYS.onboarded,
  "zion.monthPoints", // streaks.ts MONTH_KEY
  "zion.gamePointsByDay", // streaks.ts GAME_KEY
  "zion.community", // community.ts PREFS_KEY
  "zion.community.posted", // community.ts POSTED_KEY
  "zion.bible", // bible.ts STATE_KEY (bookmarks/highlights re-sync from users/{uid}/bible)
  "zion.journal", // journal.ts LOCAL_KEY (re-syncs from users/{uid}/journal)
];

/** Uid whose data is currently on this device. */
const OWNER_KEY = "zion.dataOwner";

export async function clearUserData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([...USER_DATA_KEYS, OWNER_KEY]);
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

/**
 * Makes sure local data belongs to `uid`, wiping it first if it belongs to someone else.
 * Data with no recorded owner (installs from before this existed) is adopted by the
 * first account that signs in, so existing members don't lose progress on update.
 */
export async function claimUserData(uid: string): Promise<void> {
  const owner = await getStr(OWNER_KEY);
  if (owner && owner !== uid) await clearUserData();
  if (owner !== uid) await setStr(OWNER_KEY, uid);
}
