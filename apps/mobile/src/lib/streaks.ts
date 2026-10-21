import { getJSON, setJSON, KEYS } from "./storage";
import { todayKey, yesterdayKey } from "./dates";
import type {
  Completions,
  Habit,
  HistoryDay,
  MarkHabitResult,
  StreakCounter,
  StreakState,
  StreakSummary,
} from "../types";

export const HABITS: Habit[] = [
  { id: "devotional", label: "Devotional", icon: "book-open-variant", points: 10 },
  { id: "bible", label: "Bible Study", icon: "book-cross", points: 10 },
  { id: "prayer", label: "Prayer", icon: "hands-pray", points: 10 },
];

const BONUS_ALL_THREE = 10; // bonus points for completing all 3 in a day

export async function getCompletions(): Promise<Completions> {
  return (await getJSON(KEYS.completions)) || {};
}

export async function getPoints(): Promise<number> {
  return (await getJSON(KEYS.points)) || 0;
}

export async function getStreaks(): Promise<StreakState> {
  return (
    (await getJSON(KEYS.streaks)) || {
      current: 0,
      best: 0,
      lastDay: null,
      perHabit: {}, // { devotional: {current,best,lastDay}, ... }
      totalDays: 0,
    }
  );
}

// Returns true if the whole-day streak advanced today (for celebration UI).
export async function markHabit(habitId: string): Promise<MarkHabitResult> {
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
  let points = await getPoints();
  points += habit ? habit.points : 10;

  // all-three bonus
  const didAll = HABITS.every((h) => day[h.id]);
  if (didAll) points += BONUS_ALL_THREE;
  await setJSON(KEYS.points, points);

  // streak logic — the "whole day" streak counts any day with >=1 habit done
  const streaks = await getStreaks();
  updateStreakFor(streaks, "whole", tk);

  // per-habit streaks
  if (!streaks.perHabit[habitId]) streaks.perHabit[habitId] = { current: 0, best: 0, lastDay: null };
  updateStreakFor(streaks.perHabit[habitId], null, tk);

  await setJSON(KEYS.streaks, streaks);

  return {
    alreadyDone: false,
    didAll,
    bonus: didAll ? BONUS_ALL_THREE : 0,
    pointsEarned: (habit ? habit.points : 10) + (didAll ? BONUS_ALL_THREE : 0),
    ...(await summary()),
  };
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
    totalDays: streaks.totalDays || 0,
    todayDone,
    doneCount,
    allDoneToday: doneCount === HABITS.length,
    perHabit: streaks.perHabit || {},
  };
}

// Build a simple 7-day history for the dashboard heat row.
export async function lastSevenDays(): Promise<HistoryDay[]> {
  const completions = await getCompletions();
  const out: HistoryDay[] = [];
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
