// Roots Academy — Zion's discipleship path (Roots department).
// "Rooted and built up in him, strengthened in the faith as you were taught" (Colossians 2:7).
//
// DRAFT CONTENT for the Pastor and the Roots Director to review and approve.
// Once the Roots team manages courses from the Zion Admin dashboard, this file
// is only the offline fallback (same pattern as src/data/seed.ts).
//
// Shape: course → weeks → lessons (+ a weekly quiz, a reflection and the
// weekly live class) → final test → certificate.

import { WEEK_1, WEEK_2 } from "./roots-101-w1w2";
import { WEEK_3, WEEK_4, FINAL_101 } from "./roots-101-w3w4";

// ── Types ────────────────────────────────────────────────────────────────────
export interface RootsQuestion {
  q: string;
  options: string[];
  /** Index into options. */
  answer: number;
}
export interface RootsLesson {
  id: string;
  title: string;
  minutes: number;
  /** Video URL, "" until the Roots team uploads one. */
  video: string;
  /** References like "John 3:16"; open in the Bible. */
  scriptures: string[];
  /** One string per paragraph. "## " starts a subheading. */
  notes: string[];
  action: string;
}
export interface RootsWeek {
  id: string;
  n: number;
  title: string;
  summary: string;
  lessons: RootsLesson[];
  reflection: string;
  quiz: RootsQuestion[];
}
/** Live class for one week. weekday: 0 = Sunday … 6 = Saturday; time is Lagos "HH:MM"; date "YYYY-MM-DD" overrides weekday. */
export interface RootsClassSchedule {
  weekday: number;
  time: string;
  minutes: number;
  date: string;
  link: string;
}
export interface RootsCourse {
  id: string;
  title: string;
  blurb: string;
  weeks: RootsWeek[];
  final: RootsQuestion[];
  schedule: Record<string, Partial<RootsClassSchedule>>;
  /** weekId → week ids whose live classes must finish before it opens. */
  unlock: Record<string, string[]>;
  classLink: string;
}
export type RootsTone = "ember" | "teal" | "sky" | "violet";
export interface RootsPathItem {
  id: string;
  title: string;
  name: string;
  who: string;
  weeks: number;
  outcome: string;
  tone: RootsTone;
  /** MaterialCommunityIcons name. */
  icon: string;
  after?: string;
  outline?: string[];
  phase2?: boolean;
}
export interface RootsElective { id: string; title: string; weeks: number; icon: string }
export interface RootsKeepItem { icon: string; title: string; text: string }

export const ROOTS_VERSE = { text: "Rooted and built up in him, and stablished in the faith, as ye have been taught.", ref: "Colossians 2:7" };

// Live class defaults. The Roots team can change every week's day, time,
// length and link from the dashboard (Roots Academy → Class schedule).
// weekday: 0 = Sunday … 6 = Saturday. time is Lagos time, "HH:MM".
export const LIVE_CLASS = { openEarly: 15 };
export const DEFAULT_SCHEDULE: Record<string, RootsClassSchedule> = {
  "101-1": { weekday: 6, time: "17:00", minutes: 60, date: "", link: "" },
  "101-2": { weekday: 6, time: "18:00", minutes: 60, date: "", link: "" },
  "101-3": { weekday: 6, time: "17:00", minutes: 60, date: "", link: "" },
  "101-4": { weekday: 6, time: "18:00", minutes: 60, date: "", link: "" },
};
// A week opens only after the live classes listed for it have taken place.
export const DEFAULT_UNLOCK: Record<string, string[]> = { "101-3": ["101-1", "101-2"], "101-4": ["101-1", "101-2"] };
export const QUIZ_SIZE = 15;
export const PASS_MARK = 0.7;
export const ATTEMPTS = 2;
export const CLASSES_NEEDED = 3;

// The learning path.
export const PATH: RootsPathItem[] = [
  { id: "101", title: "Roots 101", name: "Membership", who: "Every new member, every convert, and anyone who wants to serve", weeks: 4, outcome: "Membership certificate · required before becoming a worker in Zion", tone: "ember", icon: "sprout" },
  { id: "201", title: "Roots 201", name: "Grow", who: "Members who've finished 101", weeks: 6, outcome: "Certificate of growth", tone: "teal", icon: "tree-outline", after: "101",
    outline: ["Walking with God daily", "Hearing God and being led by the Spirit", "Character: the fruit of the Spirit", "Freedom: forgiveness and healing", "Faith, trials and endurance", "Living on mission"] },
  { id: "301", title: "Roots 301", name: "Serve", who: "Workers growing in their service", weeks: 6, outcome: "Certificate of service", tone: "sky", icon: "hand-heart-outline", after: "201",
    outline: ["The heart of a servant", "Excellence and faithfulness", "Honour, order and authority", "Serving on a team", "The Zion workforce standard", "Your department: shadowing week"] },
  { id: "401", title: "Roots 401", name: "Lead", who: "HODs, unit leads and BOND House leaders", weeks: 8, outcome: "Leadership certificate", tone: "violet", icon: "crown-outline", after: "301", phase2: true,
    outline: ["The leader's private life", "Vision and direction", "Building and caring for people", "Raising your second seat", "Planning, reports and review", "Handling conflict", "Leading in the Spirit", "Finishing well"] },
];

export const ELECTIVES: RootsElective[] = [
  { id: "prayer", title: "Prayer that works", weeks: 3, icon: "hands-pray" },
  { id: "spirit", title: "The Person of the Holy Spirit", weeks: 4, icon: "fire" },
  { id: "study", title: "How to study the Bible", weeks: 3, icon: "book-open-variant" },
  { id: "money", title: "Money and stewardship", weeks: 3, icon: "cash-multiple" },
  { id: "purpose", title: "Purpose and work", weeks: 3, icon: "compass-outline" },
  { id: "faith", title: "Sharing your faith (with Viral)", weeks: 2, icon: "bullhorn-outline" },
  { id: "marriage", title: "Marriage and singleness", weeks: 4, icon: "heart-outline" },
  { id: "apologetics", title: "Apologetics: why we believe", weeks: 4, icon: "shield-check-outline" },
  { id: "warfare", title: "Spiritual warfare", weeks: 3, icon: "sword-cross" },
  { id: "history", title: "Church history in one month", weeks: 4, icon: "history" },
];

// Ways Roots keeps every member growing after 101.
export const KEEP_ROOTED: RootsKeepItem[] = [
  { icon: "calendar-month-outline", title: "Monthly teaching sync", text: "Each month's sermons become a short course: notes, a 5-question check and a discussion guide, posted the Tuesday after each Sunday. Finish the month, earn the month's badge." },
  { icon: "home-group", title: "BOND Houses", text: "Your weekly home fellowship uses the Roots discussion guide, so what's taught on Sunday is talked through in the week." },
  { icon: "account-heart-outline", title: "Timothy pairs", text: "Every new member is paired with a mature believer for three months." },
  { icon: "microphone-question", title: "Ask the Pastor", text: "A monthly live online Q&A. Answers are added to the Roots Library." },
  { icon: "bookshelf", title: "Roots Library", text: "Recommended books, sermons by topic and past class recordings." },
];


// Built-in copy of Roots 101. Once the Roots team publishes the course from the
// dashboard, the published copy replaces this (src/lib/rootsContent.ts).
export const COURSE_101: RootsCourse = {
  id: "101",
  title: "Roots 101: Membership",
  blurb: "Four weeks to settle you in Christ and at home in Zion: teaching notes, a weekly live class, reflections, quizzes and a membership certificate at the end. Roots 101 is required before you can become a worker in Zion.",
  weeks: [WEEK_1, WEEK_2, WEEK_3, WEEK_4],
  final: FINAL_101,
  schedule: DEFAULT_SCHEDULE,
  unlock: DEFAULT_UNLOCK,
  classLink: "",
};

// Live registry, updated in place when the dashboard copy loads.
export const COURSES: Record<string, RootsCourse> = { "101": COURSE_101 };
