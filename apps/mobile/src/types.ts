// Shared domain types. Screens in app/ import these alongside the lib helpers.
import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { User } from "@react-native-firebase/auth";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// ── Content (bundled seed + published Firestore docs from the CMS) ────────────────────────────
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
  id?: string; // Firestore doc id; seed items have none
  date: string;
  title: string;
  category: string;
  body: string;
  image: string;
  link?: string; // optional Instagram/YouTube/web link
}

export interface Sermon {
  id?: string; // Firestore doc id; seed items have none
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
  id?: string; // Firestore doc id; bundled "Quick play" questions have none (practice only)
  q: string;
  options: string[];
  answer: number; // index into options
  ref: string;
}

// A published group of trivia questions (Firestore `triviaSets/{id}`).
export interface TriviaSet {
  id: string;
  title: string;
  order: number;
  retryable: boolean; // missing in Firestore = true
}

// Own `userSetResults/{uid}_{setId}` doc.
export interface SetResult {
  setId: string;
  attempts: number;
  bestScore: number;
  lastScore: number;
  bestTotal: number; // questions in the best attempt (10 if missing)
  lastTotal: number;
}

export interface TriviaAnswer {
  questionId: string;
  choice: number; // -1 = timed out
}

export interface CycleRef {
  id: string;
  title: string;
}

export interface AttemptResult {
  score: number;
  total: number;
  pointsAdded: number;
  cycle: CycleRef | null;
  correct: Record<string, number>;
}

export type SubmitOutcome =
  | { kind: "ok"; result: AttemptResult }
  | { kind: "already_played"; bestScore: number }
  | { kind: "skipped" } // API not configured / not signed in
  | { kind: "error"; message: string; retryable: boolean };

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

// ── Leaderboard (Firestore `leaderboardCycles/{id}/entries/{uid}`) ─────────
export interface LeaderboardRow {
  uid: string;
  name: string;
  photo: string | null;
  points: number;
  rank: number;
  isMe: boolean;
}

export interface LeaderboardCycle {
  id: string;
  title: string;
  startAt: number; // epoch ms
  endAt: number; // epoch ms
}

export interface Leaderboard {
  cycle: LeaderboardCycle;
  final: boolean; // true = most recently ended cycle (no active one)
  rows: LeaderboardRow[]; // top 50
  me: LeaderboardRow | null; // my entry (with rank) even if outside top 50
  fetchedAt: number;
}

export type LeaderboardResult =
  | { kind: "board"; board: Leaderboard; stale: boolean }
  | { kind: "none" } // no cycle has ever run
  | { kind: "error"; message: string }
  | { kind: "unsupported" }; // web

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
