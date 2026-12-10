// Community: the "Your Tribe" feed, reactions (wave/hype/celebrate…), push-token registration
// and each member's sharing / notification preferences.
//
// Privacy: only a first name + the kind of activity is shared (never journal
// or note text). Members can turn sharing off; the feed is visible to
// signed-in members only (firestore.rules). Push fan-out, throttling and the
// daily nudges run server-side in functions/ — the app only records events.
import * as Notifications from "expo-notifications";
import { screenshotMode } from "./screenshots";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { getFirestoreModule, firestoreInstance, authInstance } from "./firebase";
import { getJSON, setJSON, KEYS } from "./storage";
import { todayKey } from "./dates";
import { parseReference, refLabel } from "./bible";
import type { FirestoreModule, Firestore } from "./firebase";
import type { MarkHabitResult } from "./streaks";
import type { Activity, ActivityType, User } from "@zion/models";

export type { ActivityType };

export interface CommunityPrefs {
  /** Post my activity to Your Tribe. */
  share: boolean;
  /** Receive community push notifications. */
  push: boolean;
}

/** Extra context passed from markHabit to the feed. */
export interface HabitExtra {
  passage?: string;
  live?: boolean;
}

export interface Reaction {
  emoji: string;
  label: string;
  done: string;
}

/** A feed row: an activity doc plus its id, a JS Date, and view-only fields. */
export type FeedRow = Omit<Activity, "createdAt" | "hidden" | "detail" | "day"> & {
  id: string;
  detail?: string;
  day?: string;
  hidden?: boolean;
  createdAt?: Activity["createdAt"];
  at: Date;
  mine?: boolean;
  /** data: URI or "" */
  avatar?: string;
};

export interface ActivityMeta {
  icon: string;
  text: (a: Pick<FeedRow, "detail">) => string;
}

/** profiles/{uid}: small public profile (not in @zion/models yet). */
export interface PublicProfile {
  name: string;
  avatar: string;
}

interface CommunityCtx {
  mod: FirestoreModule;
  db: Firestore;
  uid: string;
}

const PREFS_KEY = "zion.community";
const POSTED_KEY = "zion.community.posted"; // { "2026-12-01": { devotional: true } }
export const STREAK_MILESTONES: number[] = [3, 7, 14, 21, 30, 40, 50, 75, 100, 150, 200, 365];

// Each kind of activity gets its own reaction people instantly understand.
export const REACTIONS: Record<ActivityType, Reaction> = {
  joined: { emoji: "👋", label: "Wave", done: "Waved" },
  streak: { emoji: "🔥", label: "Hype", done: "Hyped" },
  all_three: { emoji: "🙌", label: "Celebrate", done: "Celebrated" },
  devotional: { emoji: "✨", label: "Cheer", done: "Cheered" },
  study: { emoji: "💡", label: "Inspired", done: "Inspired" },
  prayer: { emoji: "🙏", label: "Pray with", done: "Praying" },
};
// Development preview only (no Firebase in the web preview): clearly-labelled
// sample rows so the design can be reviewed. Empty in a release build.
export const PREVIEW_FEED: FeedRow[] = __DEV__ || screenshotMode
  ? [
      { day: todayKey(), id: "p1", uid: "u1", name: "Tolu", type: "all_three", amens: 6, at: new Date(Date.now() - 4 * 60000) },
      { day: todayKey(), id: "p2", uid: "u2", name: "Femi", type: "streak", detail: "7", amens: 11, at: new Date(Date.now() - 22 * 60000) },
      { day: todayKey(), id: "p3", uid: "u3", name: "Grace", type: "study", detail: "John 15:1–11", amens: 2, at: new Date(Date.now() - 50 * 60000) },
      { day: todayKey(), id: "p4", uid: "u4", name: "Seun", type: "joined", amens: 9, at: new Date(Date.now() - 2 * 3600000) },
      { day: todayKey(), id: "p5", uid: "u5", name: "Ada", type: "devotional", amens: 1, at: new Date(Date.now() - 3 * 3600000) },
      { day: todayKey(), id: "p6", uid: "u6", name: "Kunle", type: "prayer", detail: "live", amens: 3, at: new Date(Date.now() - 5 * 3600000) },
    ]
  : [];
export const reactionFor = (type: ActivityType | string): Reaction => REACTIONS[type as ActivityType] || REACTIONS.devotional;

export const ACTIVITY: Record<ActivityType, ActivityMeta> = {
  devotional: { icon: "book-open-variant", text: (a) => "finished today's devotional ✦" },
  study: { icon: "book-cross", text: (a) => (a.detail ? `studied ${a.detail}` : "logged a Bible study") },
  prayer: { icon: "hands-pray", text: (a) => (a.detail === "live" ? "joined morning prayer" : "spent time in prayer") },
  all_three: { icon: "trophy", text: () => "completed all three today — devotional, Bible study & prayer 🏆" },
  streak: { icon: "fire", text: (a) => `hit a ${a.detail}-day streak 🔥` },
  joined: { icon: "account-heart", text: () => "just joined Zion — wave hello! 👋" },
};

function ctx(): CommunityCtx | null {
  const mod = getFirestoreModule();
  const db = firestoreInstance();
  const user = authInstance()?.currentUser;
  if (!mod || !db || !user) return null;
  return { mod, db, uid: user.uid };
}

export const communityAvailable = (): boolean => !!ctx();

// ── Preferences ────────────────────────────────────────────────────────────
export async function getCommunityPrefs(): Promise<CommunityPrefs> {
  return { share: true, push: true, ...((await getJSON<Partial<CommunityPrefs>>(PREFS_KEY)) || {}) };
}

export async function setCommunityPrefs(patch: Partial<CommunityPrefs>): Promise<CommunityPrefs> {
  const next = { ...(await getCommunityPrefs()), ...patch };
  await setJSON(PREFS_KEY, next);
  const c = ctx();
  if (c) {
    try {
      await c.mod.setDoc(c.mod.doc(c.db, "users", c.uid), { communityPush: !!next.push, shareActivity: !!next.share } satisfies Partial<User>, { merge: true });
    } catch { /* offline */ }
  }
  return next;
}

// ── Recording activity ─────────────────────────────────────────────────────
function firstName(full: string | null | undefined): string {
  return String(full || "A friend").trim().split(/\s+/)[0].slice(0, 30) || "A friend";
}

// Posts one activity. Each kind is posted at most once a day per member
// (streaks once per milestone), so the feed stays meaningful.
export async function postActivity(type: ActivityType | string, detail = ""): Promise<void> {
  if (!ACTIVITY[type as ActivityType]) return;
  const prefs = await getCommunityPrefs();
  if (!prefs.share && type !== "joined") return;
  const c = ctx();
  if (!c) return;
  const day = todayKey();
  const posted = (await getJSON<Record<string, Record<string, boolean>>>(POSTED_KEY)) || {};
  const key = type === "streak" ? `streak-${detail}` : type;
  if (posted[day]?.[key]) return;
  const profile = (await getJSON<{ name?: string }>(KEYS.profile)) || {};
  try {
    await c.mod.addDoc(c.mod.collection(c.db, "activity"), {
      uid: c.uid,
      name: firstName(profile.name),
      type,
      detail: String(detail || "").slice(0, 60),
      day,
      hidden: false,
      amens: 0,
      createdAt: c.mod.serverTimestamp(),
    });
    // keep only the last week of the "already posted" map
    const fresh = Object.fromEntries(Object.entries(posted).filter(([d]) => d >= todayKey(new Date(Date.now() - 7 * 86400000))));
    fresh[day] = { ...(fresh[day] || {}), [key]: true };
    await setJSON(POSTED_KEY, fresh);
  } catch { /* offline — not retried; the feed is best-effort */ }
}

// Called after any habit is completed (see streaks.markHabit).
export async function onHabitCompleted(habitId: string, result: MarkHabitResult | null | undefined, extra: HabitExtra = {}): Promise<void> {
  if (!result || result.alreadyDone) return;
  if (habitId === "study" || habitId === "bible") {
    // Only share a recognised Bible reference — never free text.
    const ref = extra.passage ? parseReference(extra.passage) : null;
    await postActivity("study", ref ? refLabel(ref.b, ref.c, ref.v, ref.v2) : "");
  } else if (habitId === "prayer") {
    await postActivity("prayer", extra.live ? "live" : "");
  } else {
    await postActivity(habitId);
  }
  if (result.didAll) await postActivity("all_three");
  if (STREAK_MILESTONES.includes(result.current)) await postActivity("streak", String(result.current));
}

// ── Profile photos (small, shared with signed-in members) ───────────────────
// Stored as a tiny JPEG (96 px) on profiles/{uid}, so faces show in the feed
// and leaderboard without needing Firebase Storage.
const avatarCache = new Map<string, { a: string; at: number }>();
const AVATAR_TTL = 10 * 60 * 1000;

export async function publishAvatar(localUri: string | null | undefined, name: string | null | undefined): Promise<boolean> {
  const c = ctx();
  if (!c) return false;
  let avatar: string | null = null;
  if (localUri) {
    try {
      const { manipulateAsync, SaveFormat } = require("expo-image-manipulator") as typeof import("expo-image-manipulator");
      const out = await manipulateAsync(localUri, [{ resize: { width: 96, height: 96 } }], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
      avatar = out.base64 ? `data:image/jpeg;base64,${out.base64}` : null;
    } catch { avatar = null; }
  }
  try {
    await c.mod.setDoc(c.mod.doc(c.db, "profiles", c.uid), { name: firstName(name), avatar: avatar || "", updatedAt: c.mod.serverTimestamp() });
    avatarCache.set(c.uid, { a: avatar || "", at: Date.now() });
    return true;
  } catch { return false; /* offline, or rules not deployed yet */ }
}

// Make sure this member's photo is on their public mini-profile. Members who
// added a photo before faces were shared (or while offline) never published
// it, so the feed showed their initial. Re-checked at most once a day.
export async function ensureAvatarPublished(profile: { photo?: string | null; name?: string | null } | null | undefined): Promise<void> {
  const c = ctx();
  if (!c || !profile?.photo) return;
  const mark = (await getJSON<{ uid?: string; photo?: string; day?: string }>("zion.avatarSync")) || {};
  const day = new Date().toDateString();
  if (mark.uid === c.uid && mark.photo === profile.photo && mark.day === day) return;
  try {
    const snap = await c.mod.getDoc(c.mod.doc(c.db, "profiles", c.uid));
    const has = snap.exists() && (snap.data() as Partial<PublicProfile> | undefined)?.avatar;
    if (has && mark.photo === profile.photo) { await setJSON("zion.avatarSync", { uid: c.uid, photo: profile.photo, day }); return; }
  } catch { /* fall through and try to publish */ }
  if (await publishAvatar(profile.photo, profile.name || "Friend")) await setJSON("zion.avatarSync", { uid: c.uid, photo: profile.photo, day });
}

export async function avatarsFor(uids: string[]): Promise<Record<string, string>> {
  const c = ctx();
  const out: Record<string, string> = {};
  if (!c) return out;
  await Promise.all(
    [...new Set(uids)].map(async (uid) => {
      const hit = avatarCache.get(uid);
      if (hit && (hit.a || Date.now() - hit.at < AVATAR_TTL)) { out[uid] = hit.a; return; }
      try {
        const snap = await c.mod.getDoc(c.mod.doc(c.db, "profiles", uid));
        const a: string = snap.exists() ? (snap.data() as Partial<PublicProfile> | undefined)?.avatar || "" : "";
        avatarCache.set(uid, { a, at: Date.now() });
        out[uid] = a;
      } catch { out[uid] = ""; }
    })
  );
  return out;
}

// ── Feed + reactions ────────────────────────────────────────────────────────
export async function loadFeed(max = 60): Promise<FeedRow[] | null> {
  const c = ctx();
  if (!c) return null;
  const q = c.mod.query(c.mod.collection(c.db, "activity"), c.mod.orderBy("createdAt", "desc"), c.mod.limit(max));
  const snap = await c.mod.getDocs(q);
  const rows: FeedRow[] = [];
  snap.forEach((d) => {
    const a = (d.data() || {}) as Activity;
    if (a.hidden) return;
    rows.push({ id: d.id, ...a, at: a.createdAt?.toDate ? a.createdAt.toDate() : new Date(), mine: a.uid === c.uid });
  });
  const av = await avatarsFor(rows.map((r) => r.uid));
  rows.forEach((r) => { r.avatar = av[r.uid] || ""; });
  // Count reactions directly so totals are right even before the server-side
  // counter (Cloud Functions) is deployed. Cheap: one count query per item.
  await Promise.all(
    rows.map(async (r) => {
      try {
        const agg = await c.mod.getCountFromServer(c.mod.collection(c.db, "activity", r.id, "amens"));
        r.amens = Math.max(Number(agg.data().count) || 0, 0);
      } catch { /* keep stored count */ }
    })
  );
  return rows;
}

// Which of these activities have I reacted to? (stored under amens/ for compatibility)
export async function myAmens(ids: string[]): Promise<Record<string, boolean>> {
  const c = ctx();
  if (!c) return {};
  const out: Record<string, boolean> = {};
  await Promise.all(
    ids.map(async (id) => {
      try {
        const s = await c.mod.getDoc(c.mod.doc(c.db, "activity", id, "amens", c.uid));
        if (s.exists()) out[id] = true;
      } catch { /* ignore */ }
    })
  );
  return out;
}

export async function setAmen(activityId: string, on: boolean): Promise<void> {
  const c = ctx();
  if (!c) return;
  const ref = c.mod.doc(c.db, "activity", activityId, "amens", c.uid);
  const profile = (await getJSON<{ name?: string }>(KEYS.profile)) || {};
  if (on) await c.mod.setDoc(ref, { uid: c.uid, name: firstName(profile.name), createdAt: c.mod.serverTimestamp() });
  else await c.mod.deleteDoc(ref);
}

// "Tolu, Femi and 21 others" — today's count by activity type.
export function summariseToday(rows: FeedRow[] | null | undefined): Record<string, string[]> {
  const today = todayKey();
  const by: Record<string, Map<string, string>> = {};
  for (const r of rows || []) {
    if (r.day !== today) continue;
    (by[r.type] = by[r.type] || new Map()).set(r.uid, r.name);
  }
  return Object.fromEntries(Object.entries(by).map(([t, m]) => [t, [...m.values()]]));
}

// ── Push token ─────────────────────────────────────────────────────────────
// Saves this phone's Expo push token on the member's (private) user doc so
// the server can send community notifications. Needs an EAS project id.
export async function registerPushToken(): Promise<string | null> {
  const c = ctx();
  if (!c || Platform.OS === "web" || !Device.isDevice) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId || projectId.startsWith("REPLACE")) return null;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") return null;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const prefs = await getCommunityPrefs();
    await c.mod.setDoc(
      c.mod.doc(c.db, "users", c.uid),
      { pushToken: token, pushPlatform: Platform.OS, communityPush: !!prefs.push, shareActivity: !!prefs.share, pushUpdatedAt: c.mod.serverTimestamp() },
      { merge: true }
    );
    return token;
  } catch {
    return null;
  }
}

export function timeAgo(date: Date): string {
  const s = Math.max(1, Math.round((Date.now() - date.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}
