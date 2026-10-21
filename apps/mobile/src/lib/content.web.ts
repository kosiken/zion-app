import { collection, getDocs, query, where } from "firebase/firestore";
import type { Firestore } from "firebase/firestore";
import { db } from "./firebase.web";
import { setJSON, KEYS } from "./storage";
import { currentUser } from "./current-user";
import { withTimeout } from "./firebase-shared";
import {
  buildContent,
  CONTENT_TIMEOUT_MESSAGE,
  CONTENT_TIMEOUT_MS,
  fallbackContent,
  toContentDoc,
  toDevotionals,
  toSermons,
  toUpdates,
  toVerses,
  type ContentDoc,
} from "./content.shared";
import type { Content } from "../types";

export { todaysDevotional, verseOfMoment } from "./content.shared";

async function fetchPublished(firestore: Firestore, name: string): Promise<ContentDoc[]> {
  const published = query(collection(firestore, name), where("published", "==", true));
  const snapshot = await withTimeout(getDocs(published), CONTENT_TIMEOUT_MS, CONTENT_TIMEOUT_MESSAGE);
  return snapshot.docs.map((item) => toContentDoc(item.id, item.data()));
}

// Web (Firebase JS SDK). Published Firestore content when signed in; else (or on failure) the cache, then the seed.
export async function loadContent(): Promise<Content> {
  const fallback = await fallbackContent();
  const firestore = db;
  if (!firestore || !(await currentUser())) return fallback;

  try {
    const [devs, verses, updates, sermons] = await Promise.all([
      fetchPublished(firestore, "devotionals").then(toDevotionals),
      fetchPublished(firestore, "verses").then(toVerses),
      fetchPublished(firestore, "updates").then(toUpdates),
      fetchPublished(firestore, "sermons").then(toSermons),
    ]);
    const content = buildContent(devs, verses, updates, sermons);
    await setJSON(KEYS.contentCache, content);
    return content;
  } catch {
    return fallback;
  }
}
