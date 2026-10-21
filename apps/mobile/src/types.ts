// Shared domain types. Screens in app/ import these alongside the lib helpers.
import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { User } from "@react-native-firebase/auth";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// ── Content (seed data + Google Sheet CSV rows) ────────────────────────────
export interface Devotional {
  date: string; // "" = evergreen; else "YYYY-MM-DD"
  title: string;
  verse: string;
  reference: string;
  body: string;
  prayer: string;
  confession: string;
}

export interface Verse {
  text: string;
  reference: string;
}

export interface Update {
  date: string;
  title: string;
  category: string;
  body: string;
  image: string;
}

export interface Sermon {
  title: string;
  series: string;
  speaker: string;
  date: string;
  youtube: string;
  spotify: string;
  apple: string;
  thumb: string;
}

export interface Content {
  devotionals: Devotional[];
  verses: Verse[];
  updates: Update[];
  sermons: Sermon[];
  fetchedAt: string;
}

export interface TriviaQuestion {
  q: string;
  options: string[];
  answer: number; // index into options
  ref: string;
}

// ── Habits & streaks ──────────────────────────────────────────────────────
export type HabitId = "devotional" | "bible" | "prayer";

export interface Habit {
  id: HabitId;
  label: string;
  icon: IconName;
  points: number;
}

export type DayCompletions = Partial<Record<string, boolean>>;
// { "2026-10-19": { devotional: true, prayer: true } }
export type Completions = Record<string, DayCompletions>;

export interface StreakCounter {
  current: number;
  best: number;
  lastDay: string | null;
}

export interface StreakState extends StreakCounter {
  perHabit: Record<string, StreakCounter>;
  totalDays: number;
}

export interface StreakSummary {
  current: number;
  best: number;
  points: number;
  totalDays: number;
  todayDone: DayCompletions;
  doneCount: number;
  allDoneToday: boolean;
  perHabit: Record<string, StreakCounter>;
}

export type MarkHabitResult =
  | ({ alreadyDone: true } & StreakSummary)
  | ({ alreadyDone: false; didAll: boolean; bonus: number; pointsEarned: number } & StreakSummary);

export interface HistoryDay {
  key: string;
  count: number;
  label: string;
}

// ── Leaderboard ───────────────────────────────────────────────────────────
export interface LeaderboardRow {
  name: string;
  points: number;
  streak: number;
  rank?: number;
  isMe?: boolean;
  photo?: string | null;
}

export interface Leaderboard {
  rows: LeaderboardRow[];
  myRank: number;
  prizeNote: string;
  shared: boolean;
}

// ── Profile, settings & session ───────────────────────────────────────────
export interface Profile {
  id?: string;
  name?: string;
  photo?: string | null;
}

export interface Reminder {
  id: string;
  title?: string;
  body?: string;
  hour: number;
  minute: number;
  enabled: boolean;
  prayer?: boolean;
}

export interface Settings {
  devotional?: boolean;
  verses?: boolean;
  reminders?: Reminder[];
}

export type AuthUser = User;

export interface Session {
  user: AuthUser | null;
  onboarded: boolean;
  setOnboarded: (value: boolean) => void;
  loading: boolean;
}
