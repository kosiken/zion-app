import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Completions, Content, Leaderboard, Profile, Reminder, Settings, StreakState, TriviaQuestion, TriviaSet } from "../types";

let activeUserId: string | null = null;
const userKeys = new Set<string>([
  "zion.profile",
  "zion.streaks",
  "zion.completions",
  "zion.points",
  "zion.readDevotionals",
  "zion.gameHigh",
  "zion.leaderboard",
  "zion.onboarded",
]);

export function setStorageUser(uid: string | null | undefined): void {
  activeUserId = uid || null;
}

function storageKey(key: string): string {
  return activeUserId && userKeys.has(key) ? `${key}.${activeUserId}` : key;
}

// Overloads: with no fallback a missing value resolves to null.
export async function getJSON<K extends StorageKey>(key: K): Promise<StorageSchema[K] | null>;
export async function getJSON<K extends StorageKey>(key: K, fallback: StorageSchema[K]): Promise<StorageSchema[K]>;
export async function getJSON<K extends StorageKey>(
  key: K,
  fallback: StorageSchema[K] | null = null
): Promise<StorageSchema[K] | null> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(key));
    return raw != null ? (JSON.parse(raw) as StorageSchema[K]) : fallback;
  } catch {
    return fallback;
  }
}

export async function setJSON<K extends StorageKey>(key: K, value: StorageSchema[K]): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey(key), JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export async function getStr(key: string, fallback = ""): Promise<string> {
  try {
    const v = await AsyncStorage.getItem(storageKey(key));
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

export async function setStr(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey(key), value);
  } catch {
    /* ignore */
  }
}

export const KEYS = {
  profile: "zion.profile",
  streaks: "zion.streaks",
  completions: "zion.completions", // { "2026-10-19": { devotional:true, prayer:true, bible:true } }
  points: "zion.points",
  settings: "zion.settings",
  readDevotionals: "zion.readDevotionals",
  gameHigh: "zion.gameHigh",
  reminders: "zion.reminders",
  onboarded: "zion.onboarded",
  contentCache: "zion.contentCache",
  triviaSets: "zion.triviaSets",
  triviaQuestions: "zion.triviaQuestions",
  leaderboard: "zion.leaderboard",
} as const;

// What each JSON key holds on disk.
export interface StorageSchema {
  "zion.profile": Profile;
  "zion.streaks": StreakState;
  "zion.completions": Completions;
  "zion.points": number;
  "zion.settings": Settings;
  "zion.readDevotionals": Record<string, boolean>; // { "2026-10-19": true }
  "zion.gameHigh": number;
  "zion.reminders": Reminder[];
  "zion.onboarded": boolean;
  "zion.contentCache": Content;
  "zion.leaderboard": Leaderboard; // last fetched board
  "zion.triviaSets": TriviaSet[]; // last fetched published sets
  "zion.triviaQuestions": Record<string, TriviaQuestion[]>; // setId -> published questions
}

export type StorageKey = keyof StorageSchema;

// Removes everything stored on this device for one user (used after account deletion).
export async function clearUserStorage(uid: string): Promise<void> {
  await AsyncStorage.multiRemove([...userKeys].map((key) => `${key}.${uid}`));
}
