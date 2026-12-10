// Personal notes: the Bible Study Journal and Sermon Notes.
//
// Saved on the phone first (works offline, instant), then copied to the
// member's private space in Firestore — users/{uid}/journal/{id} — so entries
// survive a lost or new phone and can be revisited years later. Only the
// owner can read or write them (see firestore.rules).
import { getFirestoreModule, firestoreInstance, authInstance } from "./firebase";
import { getJSON, setJSON } from "./storage";
import { todayKey } from "./dates";
import type { JournalEntry, JournalKind, SermonNoteEntry, StudyEntry } from "@zion/models";

export type { JournalEntry, JournalKind, SermonNoteEntry, StudyEntry };

/** An entry as kept on the phone: the Firestore doc plus sync bookkeeping. */
export type LocalJournalEntry = JournalEntry & {
  synced?: boolean;
  /** Tombstone until the delete reaches the cloud. */
  deleted?: boolean;
};
/** What screens pass to saveEntry: id/date/timestamps are filled in when missing. */
export type JournalDraft =
  | (Omit<StudyEntry, "id" | "date" | "createdAt" | "updatedAt"> & Partial<Pick<StudyEntry, "id" | "date" | "createdAt" | "updatedAt">>)
  | (Omit<SermonNoteEntry, "id" | "date" | "createdAt" | "updatedAt"> & Partial<Pick<SermonNoteEntry, "id" | "date" | "createdAt" | "updatedAt">>);
type JournalStore = Record<string, LocalJournalEntry>;

export const KINDS: { study: "study"; sermon: "sermon" } = { study: "study", sermon: "sermon" };
const LOCAL_KEY = "zion.journal";

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cloud() {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  const uid = authInstance()?.currentUser?.uid;
  if (!mod || !db || !uid) return null;
  return { mod, db, col: mod.collection(db, "users", uid, "journal") };
}

async function readAll(): Promise<JournalStore> {
  return (await getJSON<JournalStore>(LOCAL_KEY)) || {};
}

// Newest first. `kind` filters to study or sermon notes.
export async function listEntries(kind?: JournalKind | null): Promise<LocalJournalEntry[]> {
  const all = Object.values(await readAll()).filter((e) => !e.deleted);
  return all
    .filter((e) => !kind || e.kind === kind)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function getEntry(id: string): Promise<LocalJournalEntry | null> {
  return (await readAll())[id] || null;
}

export async function saveEntry(entry: JournalDraft): Promise<LocalJournalEntry> {
  const all = await readAll();
  const id = entry.id || newId();
  const saved = {
    ...entry,
    id,
    date: entry.date || todayKey(),
    createdAt: entry.createdAt || Date.now(),
    updatedAt: Date.now(),
    synced: false,
  } as LocalJournalEntry;
  all[id] = saved;
  await setJSON(LOCAL_KEY, all);
  pushOne(saved); // fire-and-forget; retried by syncJournal()
  return saved;
}

export async function deleteEntry(id: string): Promise<void> {
  const all = await readAll();
  if (!all[id]) return;
  all[id] = { ...all[id], deleted: true, updatedAt: Date.now(), synced: false };
  await setJSON(LOCAL_KEY, all);
  pushOne(all[id]);
}

async function pushOne(entry: LocalJournalEntry): Promise<void> {
  const c = cloud();
  if (!c) return;
  try {
    const ref = c.mod.doc(c.col, entry.id);
    if (entry.deleted) await c.mod.deleteDoc(ref);
    else {
      const { synced, ...data } = entry;
      await c.mod.setDoc(ref, data);
    }
    const all = await readAll();
    if (entry.deleted) delete all[entry.id];
    else if (all[entry.id]) all[entry.id].synced = true;
    await setJSON(LOCAL_KEY, all);
  } catch {
    /* offline — retried on next sync */
  }
}

// Two-way sync after sign-in / on app start: upload anything not yet synced,
// then pull entries made on other devices (newest edit wins).
export async function syncJournal(): Promise<void> {
  const c = cloud();
  if (!c) return;
  const all = await readAll();
  for (const e of Object.values(all)) if (!e.synced) await pushOne(e);
  try {
    const snap = await c.mod.getDocs(c.col);
    const fresh = await readAll();
    snap.forEach((d) => {
      const remote = { ...(d.data() as JournalEntry), id: d.id, synced: true } as LocalJournalEntry;
      const local = fresh[d.id];
      if (!local || (local.synced && (remote.updatedAt || 0) >= (local.updatedAt || 0))) fresh[d.id] = remote;
    });
    await setJSON(LOCAL_KEY, fresh);
  } catch {
    /* offline */
  }
}

// Has the member already logged a Bible study today?
export async function studiedToday(): Promise<boolean> {
  const today = todayKey();
  return (await listEntries(KINDS.study)).some((e) => e.date === today);
}
