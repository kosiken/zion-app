import { trivia } from "../data/trivia";
import type { TriviaQuestion } from "../types";

export async function loadTriviaQuestions(): Promise<TriviaQuestion[]> {
  return trivia;
}
