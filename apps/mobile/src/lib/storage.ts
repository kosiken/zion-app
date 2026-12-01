import AsyncStorage from "@react-native-async-storage/async-storage";

// Values are trusted to have the shape they were saved with; callers name it via T.
export async function getJSON<T>(key: string): Promise<T | null>;
export async function getJSON<T>(key: string, fallback: T): Promise<T>;
export async function getJSON<T>(key: string, fallback: T | null = null): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw != null ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export async function getStr(key: string, fallback = ""): Promise<string> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

export async function setStr(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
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
} as const;
export type StorageKey = (typeof KEYS)[keyof typeof KEYS];
