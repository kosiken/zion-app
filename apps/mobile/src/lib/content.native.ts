import { collection, getDocs, getFirestore, query, where } from "@react-native-firebase/firestore";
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

async function fetchPublished(name: string): Promise<ContentDoc[]> {
  const published = query(collection(getFirestore(), name), where("published", "==", true));
  const snapshot = await withTimeout(getDocs(published), CONTENT_TIMEOUT_MS, CONTENT_TIMEOUT_MESSAGE);
  return snapshot.docs.map((item) => toContentDoc(item.id, item.data()));
}

// Published Firestore content when signed in; else (or on failure) the cache, then the seed.
export async function loadContent(): Promise<Content> {
  const fallback = await fallbackContent();
  if (!(await currentUser())) return fallback;

  try {
    const [devs, verses, updates, sermons] = await Promise.all([
      fetchPublished("devotionals").then(toDevotionals),
      fetchPublished("verses").then(toVerses),
      fetchPublished("updates").then(toUpdates),
      fetchPublished("sermons").then(toSermons),
    ]);
    const content = buildContent(devs, verses, updates, sermons);
    await setJSON(KEYS.contentCache, content);
    return content;
  } catch {
    return fallback;
  }
}
