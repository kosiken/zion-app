// Shared (client + server) leaderboard cycle helpers. Cycle times are entered in Africa/Lagos (WAT, UTC+1, no DST).
import { z } from "zod";

export const CYCLE_TIME_ZONE = "Africa/Lagos";
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const LOCAL_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** "YYYY-MM-DDTHH:mm" in Lagos time → epoch ms, or null if malformed. */
export function lagosInputToMs(value: string): number | null {
  if (!LOCAL_PATTERN.test(value)) return null;
  const ms = Date.parse(`${value}:00+01:00`);
  return Number.isFinite(ms) ? ms : null;
}

/** Epoch ms → "YYYY-MM-DDTHH:mm" in Lagos time, for datetime-local inputs. */
export function msToLagosInput(ms: number): string {
  return new Date(ms + LAGOS_OFFSET_MS).toISOString().slice(0, 16);
}

export function formatLagos(ms: number): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: CYCLE_TIME_ZONE, dateStyle: "medium", timeStyle: "short" }).format(ms) + " WAT";
}

export type CycleStatus = "Upcoming" | "Active" | "Ended";
export function cycleStatus(startMs: number, endMs: number, now: number = Date.now()): CycleStatus {
  if (now < startMs) return "Upcoming";
  return now < endMs ? "Active" : "Ended";
}

export const cycleSchema = z
  .object({
    title: z.string().trim().min(1, "Enter a title.").max(200),
    startAt: z.string().trim().regex(LOCAL_PATTERN, "Enter a start date and time."),
    endAt: z.string().trim().regex(LOCAL_PATTERN, "Enter an end date and time."),
  })
  .refine((v) => (lagosInputToMs(v.endAt) ?? 0) > (lagosInputToMs(v.startAt) ?? 0), {
    message: "End must be after start.",
    path: ["endAt"],
  });
export type CycleInput = z.infer<typeof cycleSchema>;
