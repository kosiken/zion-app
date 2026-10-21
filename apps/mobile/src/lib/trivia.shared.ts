// Pure trivia helpers (no Firebase), shared by trivia.native.ts / trivia.web.ts.
import { API } from "../config";
import { bundledSet } from "../data/trivia";
import type { AttemptResult, SetResult, SubmitOutcome, TriviaAnswer, TriviaQuestion, TriviaSet } from "../types";
import { getJSON, setJSON, KEYS } from "./storage";
import type { DocData } from "./firebase-shared";
import type { SignedInUser } from "./current-user";

export const TRIVIA_TIMEOUT_MS = 8000;
export const TRIVIA_TIMEOUT_MESSAGE = "Trivia request timed out";

export function validQuestion(value: DocData): value is DocData & TriviaQuestion {
  return typeof value.q === "string"
    && typeof value.ref === "string"
    && Array.isArray(value.options)
    && value.options.length === 4
    && value.options.every((option: unknown) => typeof option === "string")
    && Number.isInteger(value.answer)
    && (value.answer as number) >= 0
    && (value.answer as number) < 4;
}

export function toQuestion(id: string, value: TriviaQuestion): TriviaQuestion {
  return { id, q: value.q, options: value.options, answer: value.answer, ref: value.ref };
}

export function toSet(id: string, data: DocData): TriviaSet {
  return {
    id,
    title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : "Untitled set",
    order: typeof data.order === "number" ? data.order : Number.MAX_SAFE_INTEGER,
    retryable: data.retryable !== false,
  };
}

export async function finishSets(sets: TriviaSet[]): Promise<TriviaSet[]> {
  const sorted = [...sets].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  await setJSON(KEYS.triviaSets, sorted);
  return sorted.length > 0 ? sorted : [bundledSet];
}

export async function cachedSets(): Promise<TriviaSet[]> {
  const cached = await getJSON(KEYS.triviaSets, []);
  // Older caches predate `retryable`; default it to true.
  return cached.length > 0 ? cached.map((set) => ({ ...set, retryable: set.retryable !== false })) : [bundledSet];
}

const num = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);

export function addSetResult(results: Record<string, SetResult>, data: DocData): void {
  if (typeof data.setId !== "string") return;
  results[data.setId] = {
    setId: data.setId,
    attempts: num(data.attempts),
    bestScore: num(data.bestScore),
    lastScore: num(data.lastScore),
    bestTotal: num(data.bestTotal) || 10,
    lastTotal: num(data.lastTotal) || 10,
  };
}

function isAttemptResult(value: unknown): value is AttemptResult {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.score === "number" && typeof v.total === "number" && typeof v.pointsAdded === "number";
}

// POSTs to the CMS scoring API with the user's ID token.
export async function postAttempt(
  user: SignedInUser | null,
  setId: string,
  answers: TriviaAnswer[],
  name: string,
  photo: string | null,
): Promise<SubmitOutcome> {
  if (!API.baseUrl || !user) return { kind: "skipped" };
  try {
    const token = await user.getIdToken();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let res: Response;
    try {
      res = await fetch(`${API.baseUrl}/api/trivia/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ setId, answers, name, photo }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
    const body: unknown = await res.json().catch(() => null);
    if (res.ok && isAttemptResult(body)) {
      const cycle = body.cycle && typeof body.cycle.id === "string" ? { id: body.cycle.id, title: String(body.cycle.title ?? "") } : null;
      return { kind: "ok", result: { ...body, cycle, correct: body.correct ?? {} } };
    }
    if (res.status === 409) {
      const best = typeof body === "object" && body !== null ? (body as { bestScore?: unknown }).bestScore : 0;
      return { kind: "already_played", bestScore: num(best) };
    }
    // 4xx won't succeed on retry (except 401 after a token refresh); 5xx might.
    return { kind: "error", message: `Server error (${res.status})`, retryable: res.status >= 500 || res.status === 401 };
  } catch {
    return { kind: "error", message: "Couldn't submit — check your connection", retryable: true };
  }
}
