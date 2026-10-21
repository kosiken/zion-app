import { collection, getDocs, getFirestore, query, where } from "@react-native-firebase/firestore";
import { BUNDLED_SET_ID, trivia as bundledTrivia } from "../data/trivia";
import type { SetResult, SubmitOutcome, TriviaAnswer, TriviaQuestion, TriviaSet } from "../types";
import { getJSON, setJSON, KEYS } from "./storage";
import { currentUser } from "./current-user";
import { withTimeout } from "./firebase-shared";
import {
  addSetResult,
  cachedSets,
  finishSets,
  postAttempt,
  toQuestion,
  toSet,
  TRIVIA_TIMEOUT_MESSAGE,
  TRIVIA_TIMEOUT_MS,
  validQuestion,
} from "./trivia.shared";

export async function loadTriviaSets(): Promise<TriviaSet[]> {
  try {
    const published = query(collection(getFirestore(), "triviaSets"), where("published", "==", true));
    const snapshot = await withTimeout(getDocs(published), TRIVIA_TIMEOUT_MS, TRIVIA_TIMEOUT_MESSAGE);
    return await finishSets(snapshot.docs.map((item) => toSet(item.id, item.data())));
  } catch {
    return cachedSets();
  }
}

export async function loadSetQuestions(setId: string): Promise<TriviaQuestion[]> {
  if (setId === BUNDLED_SET_ID) return bundledTrivia;
  const cache = await getJSON(KEYS.triviaQuestions, {});
  try {
    const published = query(
      collection(getFirestore(), "triviaQuestions"),
      where("setId", "==", setId),
      where("published", "==", true),
    );
    const snapshot = await withTimeout(getDocs(published), TRIVIA_TIMEOUT_MS, TRIVIA_TIMEOUT_MESSAGE);
    const questions = snapshot.docs.flatMap((item) => {
      const data = item.data();
      return validQuestion(data) ? [toQuestion(item.id, data)] : [];
    });
    await setJSON(KEYS.triviaQuestions, { ...cache, [setId]: questions });
    return questions;
  } catch (error) {
    const cached = cache[setId];
    // Cached questions without ids (older app versions) can't be scored; refetch instead.
    if (cached && cached.every((question) => question.id)) return cached;
    throw error;
  }
}

export async function loadMyResults(): Promise<Record<string, SetResult>> {
  const uid = (await currentUser())?.uid;
  if (!uid) return {};
  const mine = query(collection(getFirestore(), "userSetResults"), where("uid", "==", uid));
  const snapshot = await withTimeout(getDocs(mine), TRIVIA_TIMEOUT_MS, TRIVIA_TIMEOUT_MESSAGE);
  const results: Record<string, SetResult> = {};
  for (const item of snapshot.docs) addSetResult(results, item.data());
  return results;
}

export async function submitAttempt(
  setId: string,
  answers: TriviaAnswer[],
  name: string,
  photo: string | null,
): Promise<SubmitOutcome> {
  return postAttempt(await currentUser(), setId, answers, name, photo);
}
