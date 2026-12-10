// Built-in Roots 101 (upstream src/data/roots.js COURSE_101): what "Reset to the app's built-in course" loads
// and what the editor starts from before anything is saved to rootsCourses/101.
import { DEFAULT_SCHEDULE, DEFAULT_UNLOCK, type RootsCourse } from "@/lib/roots";
import { WEEK_1, WEEK_2 } from "./roots-101-w1w2";
import { WEEK_3, WEEK_4, FINAL_101 } from "./roots-101-w3w4";

export const COURSE_101: Omit<RootsCourse, "published"> = {
  title: "Roots 101: Membership",
  blurb: "Four weeks to settle you in Christ and at home in Zion: teaching notes, a weekly live class, reflections, quizzes and a membership certificate at the end. Roots 101 is required before you can become a worker in Zion.",
  weeks: [WEEK_1, WEEK_2, WEEK_3, WEEK_4],
  final: FINAL_101,
  schedule: DEFAULT_SCHEDULE,
  unlock: DEFAULT_UNLOCK,
  classLink: "",
};
