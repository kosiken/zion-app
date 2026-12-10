// Roots Academy course shape, the built-in Roots 101 copy and the save schema.
// Saved to rootsCourses/101; the app uses it once `published` is true, otherwise its own built-in copy.
import { z } from "zod";

export interface RootsQuestion { q: string; options: string[]; answer: number }
export interface RootsLesson { id: string; title: string; minutes: number; video: string; scriptures: string[]; notes: string[]; action: string }
export interface RootsWeek { id: string; n: number; title: string; summary: string; reflection: string; lessons: RootsLesson[]; quiz: RootsQuestion[] }
export interface RootsClass { weekday: number; time: string; minutes: number; date: string; link: string }
export interface RootsCourse {
  title: string;
  blurb: string;
  weeks: RootsWeek[];
  final: RootsQuestion[];
  schedule: Record<string, RootsClass>;
  unlock: Record<string, string[]>;
  classLink: string;
  published: boolean;
}
export interface Certificate { id: string; number: string; name: string; course: string; issuedAt: number; uid: string; confirmed: boolean; confirmedBy?: string }

export const ROOTS_COURSE_ID = "101";

export const DEFAULT_SCHEDULE: Record<string, RootsClass> = {
  "101-1": { weekday: 6, time: "17:00", minutes: 60, date: "", link: "" },
  "101-2": { weekday: 6, time: "18:00", minutes: 60, date: "", link: "" },
  "101-3": { weekday: 6, time: "17:00", minutes: 60, date: "", link: "" },
  "101-4": { weekday: 6, time: "18:00", minutes: 60, date: "", link: "" },
};
export const DEFAULT_UNLOCK: Record<string, string[]> = { "101-3": ["101-1", "101-2"], "101-4": ["101-1", "101-2"] };

const question = z.object({ q: z.string().trim().min(1), options: z.array(z.string()).min(2).max(4), answer: z.number().int().min(0).max(3) })
  .refine((x) => x.answer < x.options.length, "The correct answer is blank.");
const lesson = z.object({
  id: z.string().min(1).max(80), title: z.string().trim().min(1).max(200), minutes: z.number().int().min(1).max(600),
  video: z.string().max(500), scriptures: z.array(z.string().max(80)).max(50), notes: z.array(z.string().max(20000)).max(200), action: z.string().max(2000),
});
const week = z.object({
  id: z.string().min(1).max(40), n: z.number().int().min(1).max(52), title: z.string().trim().min(1).max(200),
  summary: z.string().max(2000), reflection: z.string().max(2000), lessons: z.array(lesson).min(1).max(30), quiz: z.array(question).max(60),
});
const klass = z.object({
  weekday: z.number().int().min(0).max(6), time: z.string().regex(/^\d{2}:\d{2}$/), minutes: z.number().int().min(15).max(240),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]), link: z.string().max(500),
});
export const rootsCourseSchema = z.object({
  title: z.string().max(200), blurb: z.string().max(2000),
  weeks: z.array(week).min(1).max(12), final: z.array(question).max(100),
  schedule: z.record(z.string(), klass), unlock: z.record(z.string(), z.array(z.string())),
  classLink: z.string().max(500), published: z.boolean(),
});

export const CERT_NUMBER = /^ZR\d{3}-\d{4}-[A-Z0-9]{6}$/;

export const COURSE_NAMES: Record<string, string> = {
  "101": "Roots 101: Membership", "201": "Roots 201: Grow", "301": "Roots 301: Serve", "401": "Roots 401: Lead",
};
