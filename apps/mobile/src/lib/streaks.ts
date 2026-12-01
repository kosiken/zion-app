import { getJSON, setJSON, KEYS } from "./storage";
import { todayKey, yesterdayKey } from "./dates";
import { onHabitCompleted, type HabitExtra } from "./community";

export type HabitId = "devotional" | "bible" | "prayer";
export interface Habit {
  id: HabitId;
  label: string;
  icon: string;
  points: number;
}
/** { "2026-10-19": { devotional: true, prayer: true, bible: true } } */
export type DayCompletions = Partial<Record<string, boolean>>;
export type Completions = Record<string, DayCompletions>;
export interface StreakCounter {
  current: number;
  best: number;
  lastDay: string | null;
}
export interface Streaks extends StreakCounter {
  perHabit: Record<string, StreakCounter>;
  totalDays: number;
}
export interface StreakSummary {
  current: number;
  best: number;
  points: number;
  monthPoints: number;
  totalDays: number;
  todayDone: DayCompletions;
  doneCount: number;
  allDoneToday: boolean;
  perHabit: Record<string, StreakCounter>;
}
export interface MarkHabitResult extends StreakSummary {
  alreadyDone: boolean;
  didAll?: boolean;
  bonus?: number;
  pointsEarned?: number;
}
export interface GamePointsResult {
  award: number;
  capped: boolean;
  remaining: number;
}
export interface DayHistory {
  key: string;
  count: number;
  label: string;
}

export const HABITS: Habit[] = [
  { id: "devotional", label: "Devotional", icon: "book-open-variant", points: 10 },
  { id: "bible", label: "Bible Study", icon: "book-cross", points: 10 },
  { id: "prayer", label: "Prayer", icon: "hands-pray", points: 10 },
];

const BONUS_ALL_THREE = 10; // bonus points for completing all 3 in a day

export async function getCompletions(): Promise<Completions> {
  return (await getJSON<Completions>(KEYS.completions)) || {};
}

export async function getPoints(): Promise<number> {
  return (await getJSON<number>(KEYS.points)) || 0;
}

export const monthKey = (d: Date = new Date()): string => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
const MONTH_KEY = "zion.monthPoints"; // { "202611": 120, ... }
const GAME_KEY = "zion.gamePointsByDay"; // { "2026-11-30": 30 }
export const GAME_DAILY_CAP = 30;

export async function getMonthPoints(mk: string = monthKey()): Promise<number> {
  return ((await getJSON<Record<string, number>>(MONTH_KEY)) || {})[mk] || 0;
}

// Every point goes through here so the all-time total and this month's
// total (used for the monthly prize) always agree.
export async function addPoints(n: number): Promise<number> {
  const add = Math.max(0, Math.round(Number(n) || 0));
  if (!add) return 0;
  await setJSON(KEYS.points, (await getPoints()) + add);
  const months = (await getJSON<Record<string, number>>(MONTH_KEY)) || {};
  const mk = monthKey();
  months[mk] = (months[mk] || 0) + add;
  await setJSON(MONTH_KEY, months);
  return add;
}

// Trivia points are capped per day so the leaderboard rewards consistency
// in prayer, study and devotion — not replaying the game.
export async function addGamePoints(score: number): Promise<GamePointsResult> {
  const tk = todayKey();
  const byDay = (await getJSON<Record<string, number>>(GAME_KEY)) || {};
  const room = Math.max(0, GAME_DAILY_CAP - (byDay[tk] || 0));
  const award = Math.min(room, Math.max(0, Math.round(Number(score) || 0)));
  byDay[tk] = (byDay[tk] || 0) + award;
  for (const k of Object.keys(byDay)) if (k < todayKey(new Date(Date.now() - 7 * 86400000))) delete byDay[k];
  await setJSON(GAME_KEY, byDay);
  await addPoints(award);
  return { award, capped: award < score, remaining: GAME_DAILY_CAP - byDay[tk] };
}

export async function getStreaks(): Promise<Streaks> {
  return (
    (await getJSON<Streaks>(KEYS.streaks)) || {
      current: 0,
      best: 0,
      lastDay: null,
      perHabit: {}, // { devotional: {current,best,lastDay}, ... }
      totalDays: 0,
    }
  );
}

// Returns true if the whole-day streak advanced today (for celebration UI).
// `extra` is passed to the community feed (e.g. { passage } or { live }).
export async function markHabit(habitId: HabitId | string, extra: HabitExtra = {}): Promise<MarkHabitResult> {
  const tk = todayKey();
  const completions = await getCompletions();
  const day = completions[tk] || {};
  if (day[habitId]) {
    // already done today — no double counting
    return { alreadyDone: true, ...(await summary()) };
  }
  day[habitId] = true;
  completions[tk] = day;
  await setJSON(KEYS.completions, completions);

  // points
  const habit = HABITS.find((h) => h.id === habitId);
  const didAll = HABITS.every((h) => day[h.id]);
  await addPoints((habit ? habit.points : 10) + (didAll ? BONUS_ALL_THREE : 0));

  // streak logic — the "whole day" streak counts any day with >=1 habit done
  const streaks = await getStreaks();
  updateStreakFor(streaks, "whole", tk);

  // per-habit streaks
  if (!streaks.perHabit[habitId]) streaks.perHabit[habitId] = { current: 0, best: 0, lastDay: null };
  updateStreakFor(streaks.perHabit[habitId], null, tk);

  await setJSON(KEYS.streaks, streaks);

  const result: MarkHabitResult = {
    alreadyDone: false,
    didAll,
    bonus: didAll ? BONUS_ALL_THREE : 0,
    pointsEarned: (habit ? habit.points : 10) + (didAll ? BONUS_ALL_THREE : 0),
    ...(await summary()),
  };
  // Share with the Your Tribe feed (best-effort, never blocks the UI).
  onHabitCompleted(habitId, result, extra).catch(() => {});
  return result;
}

function updateStreakFor(obj: StreakCounter & { totalDays?: number }, mode: "whole" | null, tk: string): void {
  const yk = yesterdayKey();
  if (obj.lastDay === tk) return; // already counted today
  if (obj.lastDay === yk) {
    obj.current = (obj.current || 0) + 1;
  } else {
    obj.current = 1; // reset or first day
  }
  obj.lastDay = tk;
  obj.best = Math.max(obj.best || 0, obj.current);
  if (mode === "whole") obj.totalDays = (obj.totalDays || 0) + 1;
}

// Recomputes "current" with grace: if lastDay is older than yesterday, streak is broken (0 shown).
export async function summary(): Promise<StreakSummary> {
  const streaks = await getStreaks();
  const completions = await getCompletions();
  const points = await getPoints();
  const monthPoints = await getMonthPoints();
  const tk = todayKey();
  const yk = yesterdayKey();

  let current = streaks.current || 0;
  if (streaks.lastDay !== tk && streaks.lastDay !== yk) current = 0;

  const todayDone = completions[tk] || {};
  const doneCount = HABITS.filter((h) => todayDone[h.id]).length;

  return {
    current,
    best: streaks.best || 0,
    points,
    monthPoints,
    totalDays: streaks.totalDays || 0,
    todayDone,
    doneCount,
    allDoneToday: doneCount === HABITS.length,
    perHabit: streaks.perHabit || {},
  };
}

// Build a simple 7-day history for the dashboard heat row.
export async function lastSevenDays(): Promise<DayHistory[]> {
  const completions = await getCompletions();
  const out: DayHistory[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = todayKey(d);
    const day = completions[key] || {};
    const count = HABITS.filter((h) => day[h.id]).length;
    out.push({ key, count, label: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
  }
  return out;
}
