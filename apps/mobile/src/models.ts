// Shared Firestore models. A copy lives in apps/mobile/src/models.ts and apps/cms/src/models.ts; keep them identical.
// Firestore data models for the Zion TCOG app (Firebase project `zion-tcog`).
//
// Inferred from the live database (field names/types sampled 2026-12-01) and
// cross-checked against the v1.1.0 handover code: admin/src/schemas.js,
// admin/src/pages/*.jsx and apps/mobile/src/lib/*.js.
//
// Conventions in the data:
//   - `Timestamp` fields are Firestore Timestamps.
//   - `EpochMs` fields are plain numbers (ms since epoch), written by the app.
//   - `IsoDate` fields are "YYYY-MM-DD" strings.
//   - Optional URL/text fields may be stored as "" rather than omitted.

import type { Timestamp } from "firebase/firestore";

export type IsoDate = string; // "YYYY-MM-DD"
export type EpochMs = number;
export type Uid = string;

/** Fields stamped by the admin dashboard on every write. */
export interface AdminStamp {
  updatedAt: Timestamp;
  /** Email of the admin who last saved the doc. */
  updatedBy: string;
}

/** Draft items are visible to admins only. A published item with a future date shows as "scheduled". */
export interface Publishable {
  published: boolean;
}

// ─── Content (written by the admin dashboard / CMS) ─────────────────────────

/** `devotionals/{id}`: "Dear Christlike". Doc id is the date ("2026-12-01"). */
export interface Devotional extends Publishable, AdminStamp {
  title: string;
  /** Empty or missing means an evergreen devotional, used on days with none. */
  date: IsoDate | "";
  verse: string;
  reference: string;
  body: string;
  prayer?: string;
  confession?: string;
}

export const UPDATE_CATEGORIES = ["News", "Announcement", "Gist", "Story", "Testimony", "Teaching", "Event"] as const;
export type UpdateCategory = (typeof UPDATE_CATEGORIES)[number];

/** `updates/{autoId}`: "From the house" weekly updates. */
export interface Update extends Publishable, AdminStamp {
  title: string;
  category: UpdateCategory | string;
  date: IsoDate;
  body: string;
  image?: string;
  /** Only our CMS sets this (link to an Instagram/YouTube post). */
  link?: string;
}

/** `sermons/{autoId}`. No docs exist yet; shape from admin/src/schemas.js. */
export interface Sermon extends Publishable, AdminStamp {
  title: string;
  speaker?: string;
  series?: string;
  date: IsoDate;
  youtube?: string;
  spotify?: string;
  apple?: string;
  thumb?: string;
}

/** `events/{autoId}`. No docs exist yet; shape from admin/src/schemas.js. Drops off after `endDate ?? date`. */
export interface ChurchEvent extends Publishable, AdminStamp {
  title: string;
  date: IsoDate;
  endDate?: IsoDate;
  /** Free text, e.g. "9:00 AM". */
  time?: string;
  location?: string;
  description?: string;
  link?: string;
  /** Button text for `link`, e.g. "Register". */
  linkLabel?: string;
  image?: string;
}

/** `verses/{autoId}`: the scripture bank (Home verse + pop-up notifications). */
export interface Verse extends Publishable, AdminStamp {
  text: string;
  reference: string;
  createdAt: Timestamp;
}

// ─── App settings ───────────────────────────────────────────────────────────

/** `settings/app`: single doc. Any missing or empty value means the app uses its built-in default. */
export interface AppSettings extends Partial<AdminStamp> {
  serviceTime?: string;
  location?: string;
  email?: string;
  /** Devotional byline. */
  pastor?: string;
  /** Google Meet link for morning prayer, also used in prayer alarm notifications. */
  prayerMeetLink?: string;
  /** "Find a church home" link. */
  joinLink?: string;
  youtube?: string;
  spotify?: string;
  applePodcast?: string;
  instagram?: string;
  website?: string;
  giving?: GivingSettings;
  notify?: NotifySettings;
  community?: CommunitySettings;
  /** Licensed Bible translation keys (dashboard → Bible translations). */
  bible?: BibleSettings;
}

/** Keys for licensed Bible translations. Blank values fall back to the build's defaults. */
export interface BibleSettings {
  /** YouVersion Platform app key (one key, many versions). */
  youversionKey?: string;
  /** Translation → YouVersion Bible id overrides, e.g. { NKJV: 114 }. */
  youversionIds?: Record<string, number | string>;
  esvKey?: string;
  nltKey?: string;
  apiBibleKey?: string;
  apiBibleBase?: string;
  /** Translation → API.Bible Bible id, e.g. { NKJV: "63097d2a0a2f7db3-01" }. */
  apiBibleIds?: Record<string, string>;
}

export interface GivingSettings {
  bank?: string;
  accountName?: string;
  accountNumber?: string;
  /** Thank-you note. */
  note?: string;
}

export interface NotifySettings {
  /** 0–23, default 6. */
  devotionalHour?: number;
  /** Default 0. */
  devotionalMinute?: number;
  /** Default 3. */
  dailyVerseCount?: number;
  /** Hour 0–23, default 9. */
  verseWindowStart?: number;
  /** Hour 0–23, default 21. */
  verseWindowEnd?: number;
  devotionalTitle?: string;
  devotionalBody?: string;
  verseTitle?: string;
}

export interface CommunitySettings {
  enabled: boolean;
  nudges: boolean;
  maxPerDay: number;
  amenMaxPerDay: number;
  /** "HH:MM" */
  quietStart: string;
  /** "HH:MM" */
  quietEnd: string;
}

// ─── Access ─────────────────────────────────────────────────────────────────

/** `admins/{email}`: doc id is the admin's email, lowercase. Used by the handover admin and firestore.rules. */
export interface Admin {
  name: string;
  /** Email of the admin who added this one. */
  addedBy?: string;
  addedAt?: Timestamp;
}

// ─── Users (written by the mobile app) ──────────────────────────────────────

/** `users/{uid}` */
export interface User {
  uid: Uid;
  email: string;
  name: string;
  createdAt: Timestamp;
  /** When onboarding finished; null while it's pending. Missing only on accounts created before this field existed. */
  onboardedAt: Timestamp | null;
  updatedAt: Timestamp;
  pushToken?: string;
  pushPlatform?: "ios" | "android" | string;
  pushUpdatedAt?: Timestamp;
  /** Opted in to Your Tribe push notifications. */
  communityPush?: boolean;
  /** Opted in to posting their activity to Your Tribe. */
  shareActivity?: boolean;
}

/** "book:chapter:verse", using the book number (1–66), e.g. "40:1:4". */
export type VerseKey = `${number}:${number}:${number}`;

/** A verse a member linked to another one. */
export interface VerseLink {
  b: number;
  c: number;
  v: number;
  v2: number | null;
  note: string;
  at: EpochMs;
}

/** `users/{uid}/bible/state`: synced Bible bookmarks and highlights. */
export interface BibleState {
  bookmarks: Record<VerseKey, { at: EpochMs; to?: number }>;
  /** Highlight colour name or hex per verse. */
  highlights: Record<VerseKey, string>;
  /** Verses a member has chained together, stored on both ends. */
  links?: Record<VerseKey, VerseLink[]>;
  updatedAt: EpochMs;
}

export type JournalKind = "study" | "sermon";

interface JournalBase {
  /** Same as the doc id. */
  id: string;
  date: IsoDate;
  createdAt: EpochMs;
  updatedAt: EpochMs;
}

/** `users/{uid}/journal/{id}` with kind "study". */
export interface StudyEntry extends JournalBase {
  kind: "study";
  passage: string;
  learnt?: string;
  revelation?: string;
}

export type SermonNoteBlock = { id: string; type: "point" | "note" | "scripture" | "quote"; text: string };
export type SermonNoteAction = { id: string; text: string; done: boolean };

/** `users/{uid}/journal/{id}` with kind "sermon". Older entries use the legacy string fields instead of blocks/actions. */
export interface SermonNoteEntry extends JournalBase {
  kind: "sermon";
  title: string;
  preacher?: string;
  series?: string;
  blocks?: SermonNoteBlock[];
  actions?: SermonNoteAction[];
  /** Legacy: comma/newline separated references. */
  scriptures?: string;
  /** Legacy */
  notes?: string;
  /** Legacy: one per line. */
  takeaways?: string;
}

export type JournalEntry = StudyEntry | SermonNoteEntry;

// ─── Your Tribe (community feed) ────────────────────────────────────────────

export type ActivityType = "joined" | "streak" | "study" | "prayer" | "devotional" | "all_three";

/** `activity/{autoId}`: a Your Tribe feed post, created by the app and moderated by admins. */
export interface Activity {
  uid: Uid;
  /** Display name at the time of posting. */
  name: string;
  type: ActivityType;
  /** Depends on type: streak length ("7"), study passage, "live" for prayer, or "". */
  detail: string;
  /** Local day key the post belongs to. */
  day: string;
  /** Count kept in sync with the `amens` subcollection. */
  amens: number;
  /** Hidden by an admin. */
  hidden: boolean;
  createdAt: Timestamp;
}

/** `activity/{id}/amens/{uid}` */
export interface Amen {
  uid: Uid;
  name: string;
  createdAt: Timestamp;
}

// ─── Leaderboard (mobile app) ───────────────────────────────────────────────

/** "mp_YYYYMM", this month's points, e.g. "mp_202612". */
export type MonthPointsKey = `mp_${number}`;

/**
 * `leaderboard/{uid}`. Scores are computed on the device and written by the client,
 * so treat them as UNVERIFIED.
 */
export type LeaderboardRow = {
  uid: Uid;
  name: string;
  /** All-time points. */
  points: number;
  /** Current streak in days. */
  streak: number;
  updatedAt: Timestamp;
} & { [K in MonthPointsKey]?: number };

// ─── Trivia ──────────────────────────────────────────────────────────────────
// Admins write Trivia and TriviaQuestion in the CMS. TriviaUserAnswer and TriviaUserResult are
// written only by the CMS scoring endpoint (POST /api/trivia/attempts), never by the app, so
// scores can be trusted. Collection names are kept from the existing CMS code.

/** `triviaSets/{id}`: one playable trivia round (a set of questions). */
export interface Trivia extends Publishable {
  title: string;
  /** Lower numbers show first in the app. */
  order: number;
  /** Off means one try per member. Leaderboard points only count a member's best score per trivia. */
  retryable: boolean;
}

export type TriviaDifficulty = "easy" | "medium" | "hard";
/** Index of an answer option, 0–3. */
export type TriviaOptionIndex = 0 | 1 | 2 | 3;

/** `triviaQuestions/{id}`: a question belonging to one Trivia. */
export interface TriviaQuestion extends Publishable {
  /** Id of the parent Trivia (`triviaSets/{setId}`). */
  setId: string;
  q: string;
  options: [string, string, string, string];
  /** Index of the correct option. Never sent to the app before the user answers. */
  answer: TriviaOptionIndex;
  difficulty: TriviaDifficulty;
  /** Scripture reference, e.g. "Genesis 6:14". */
  ref: string;
}

/**
 * `triviaAttempts/{autoId}`: one submission of answers to a Trivia (one play-through).
 * `questionIds[i]` was answered with `answers[i]`.
 */
export interface TriviaUserAnswer {
  uid: Uid;
  setId: string;
  /** Leaderboard cycle active when played, if any. */
  cycleId: string | null;
  questionIds: string[];
  /** Chosen option per question; -1 means unanswered (ran out of time). */
  answers: (TriviaOptionIndex | -1)[];
  /** Number of correct answers. */
  score: number;
  /** Number of questions answered. */
  total: number;
  /** Leaderboard points this attempt added (improvement over the previous best). */
  pointsAdded: number;
  createdAt: Timestamp;
}

/** `userSetResults/{uid}_{setId}`: a member's running result for one Trivia, updated on each attempt. */
export interface TriviaUserResult {
  uid: Uid;
  setId: string;
  attempts: number;
  bestScore: number;
  bestTotal: number;
  lastScore: number;
  lastTotal: number;
  lastAt: Timestamp;
}

/** Doc id of a TriviaUserResult. */
export const triviaUserResultId = (uid: Uid, setId: string) => `${uid}_${setId}`;

// ─── Collection map ─────────────────────────────────────────────────────────

export interface Collections {
  devotionals: Devotional;
  updates: Update;
  sermons: Sermon;
  events: ChurchEvent;
  verses: Verse;
  settings: AppSettings;
  admins: Admin;
  users: User;
  activity: Activity;
  leaderboard: LeaderboardRow;
  triviaSets: Trivia;
  triviaQuestions: TriviaQuestion;
  triviaAttempts: TriviaUserAnswer;
  userSetResults: TriviaUserResult;
}

export type CollectionName = keyof Collections;
