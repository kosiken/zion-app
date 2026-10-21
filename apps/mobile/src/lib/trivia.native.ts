import { collection, getDocs, getFirestore, query, where } from "@react-native-firebase/firestore";
import { trivia as bundledTrivia } from "../data/trivia";
import type { TriviaQuestion } from "../types";

function validQuestion(value: Record<string, unknown>): value is Record<string, unknown> & TriviaQuestion {
  return typeof value.q === "string"
    && typeof value.ref === "string"
    && Array.isArray(value.options)
    && value.options.length === 4
    && value.options.every((option: unknown) => typeof option === "string")
    && Number.isInteger(value.answer)
    && (value.answer as number) >= 0
    && (value.answer as number) < 4;
}

export async function loadTriviaQuestions(): Promise<TriviaQuestion[]> {
  try {
    const published = query(collection(getFirestore(), "triviaQuestions"), where("published", "==", true));
    const snapshot = await Promise.race([
      getDocs(published),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Trivia request timed out")), 8000)),
    ]);
    const questions = snapshot.docs.map((item) => item.data()).filter(validQuestion);
    return questions.length >= 10 ? questions : bundledTrivia;
  } catch {
    return bundledTrivia;
  }
}
