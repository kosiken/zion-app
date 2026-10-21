// Shared signature for the platform-split trivia.native.ts / trivia.web.ts.
import type { SetResult, SubmitOutcome, TriviaAnswer, TriviaQuestion, TriviaSet } from "../types";

export declare function loadTriviaSets(): Promise<TriviaSet[]>;
export declare function loadSetQuestions(setId: string): Promise<TriviaQuestion[]>;
export declare function loadMyResults(): Promise<Record<string, SetResult>>;
export declare function submitAttempt(
  setId: string,
  answers: TriviaAnswer[],
  name: string,
  photo: string | null,
): Promise<SubmitOutcome>;
