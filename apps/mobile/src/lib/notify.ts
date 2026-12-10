import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { NOTIFY, CHURCH } from "../config";
import { seedVerses, seedDevotionals } from "../data/seed";
import { devotionalFor } from "./content";
import { todayKey, dayOfYear } from "./dates";
import { getJSON, setJSON, KEYS } from "./storage";
import type { ContentBundle } from "./content";
import { AFFIRMATIONS } from "../data/affirmations";
import { getRoots, courseProgress, classLink } from "./roots";

export interface Reminder {
  id: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
  enabled: boolean;
  /** Prayer reminders carry the Google Meet link. */
  prayer?: boolean;
  /** Bible-study reminders open /study. */
  study?: boolean;
  /** Early heads-ups, in minutes before the time (up to two; 0 = off). */
  lead?: number[];
  /** Added by the member on the Reminders screen. */
  custom?: boolean;
}
/** Saved at KEYS.settings. */
export interface ReminderSettings {
  reminders: Reminder[];
  devotional: boolean;
  verses: boolean;
  /** Heads-ups before the morning devotional, in minutes. */
  devotionalLead: number[];
  /** Mix faith affirmations in with the scripture pop-ups. */
  affirmations: boolean;
  /** Roots live-class reminders. */
  rootsClass: boolean;
}
export type NotificationStatus = "granted" | "denied" | "undetermined" | "unsupported";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Default alarms. Saved the first time they're read, so they work for every
// member — even someone who never opens the Reminders screen.
// `lead` = early heads-ups, in minutes before the time (two by default).
export const DEFAULT_LEAD: number[] = [30, 10];
export const LEAD_CHOICES: number[] = [0, 5, 10, 15, 30, 45, 60, 90, 120];
export const DEFAULT_REMINDERS: Reminder[] = [
  { id: "morning-devotion", title: "Morning Devotion Prayer", body: "Start your day with Jesus — join us live.", hour: 6, minute: 0, enabled: true, prayer: true, lead: DEFAULT_LEAD },
  { id: "morning-prayer", title: "Personal Prayer", body: "Begin the day in His presence.", hour: 6, minute: 30, enabled: true, prayer: true, lead: DEFAULT_LEAD },
  { id: "bible-study", title: "Bible Study", body: "Open the Word and feed your spirit.", hour: 19, minute: 0, enabled: true, study: true, lead: DEFAULT_LEAD },
  { id: "evening-prayer", title: "Evening Prayer", body: "End the day giving thanks.", hour: 21, minute: 30, enabled: false, prayer: true, lead: DEFAULT_LEAD },
];

/** A reminder's active heads-ups (minutes before), at most two, zeros dropped. */
export const leadOf = (r?: { lead?: number[] } | null): number[] =>
  (Array.isArray(r?.lead) ? r.lead : DEFAULT_LEAD).map(Number).filter((m) => m > 0).slice(0, 2);
const minus = (hour: number, minute: number, m: number) => {
  const t = (((hour * 60 + minute - m) % 1440) + 1440) % 1440;
  return { hour: Math.floor(t / 60), minute: t % 60 };
};
const ahead = (m: number) => (m >= 60 ? `${m / 60 === 1 ? "1 hour" : `${+(m / 60).toFixed(1)} hours`}` : `${m} minutes`);
type HeadsUpKind = "prayer" | "study" | "devotional" | "other";
function headsUp(kind: HeadsUpKind, title: string, m: number): { title: string; body: string } {
  const when = ahead(m);
  if (kind === "prayer") return m >= 20
    ? { title: `🙏 ${title} in ${when}`, body: "Start getting ready: find a quiet place, put your phone on silent and prepare your heart." }
    : { title: `🙏 ${title} in ${when}`, body: "Almost time. Grab your Bible and settle in — God is waiting to meet with you." };
  if (kind === "study") return m >= 20
    ? { title: `📖 ${title} in ${when}`, body: "Get your Bible, journal and a pen ready. Pick a quiet spot." }
    : { title: `📖 ${title} in ${when}`, body: "Nearly time to open the Word. Finish up what you're doing and get set." };
  if (kind === "devotional") return m >= 20
    ? { title: `🌅 Dear Christlike in ${when}`, body: "Today's devotional opens soon. Start your day with Jesus." }
    : { title: `🌅 Dear Christlike in ${when}`, body: "Your devotional is almost ready. Find a quiet corner." };
  return { title: `⏰ ${title} in ${when}`, body: "A gentle heads-up so you can get ready." };
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  const s = (await getJSON<Partial<ReminderSettings>>(KEYS.settings)) || {};
  let changed = false;
  if (!Array.isArray(s.reminders)) { s.reminders = DEFAULT_REMINDERS; changed = true; }
  if (s.devotional === undefined) { s.devotional = true; changed = true; }
  if (s.verses === undefined) { s.verses = true; changed = true; }
  if (s.devotionalLead === undefined) { s.devotionalLead = DEFAULT_LEAD; changed = true; }
  if (s.affirmations === undefined) { s.affirmations = true; changed = true; }
  if (s.rootsClass === undefined) { s.rootsClass = true; changed = true; }
  if (changed) await setJSON(KEYS.settings, s);
  return s as ReminderSettings;
}

export async function saveReminderSettings(s: ReminderSettings): Promise<boolean> {
  await setJSON(KEYS.settings, s);
  return rescheduleAll();
}

// "granted" | "denied" | "undetermined" | "unsupported"
export async function notificationStatus(): Promise<NotificationStatus> {
  if (Platform.OS === "web" || !Device.isDevice) return "unsupported";
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

// prompt=false never shows the system permission dialog (used at app start);
// the dialog is only shown at a meaningful moment (onboarding, Reminders).
export async function registerForNotifications({ prompt = true }: { prompt?: boolean } = {}): Promise<boolean> {
  if (Platform.OS === "web" || !Device.isDevice) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== "granted" && prompt) {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== "granted") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Zion",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#E9CE9F",
    });
  }
  return true;
}

// iOS keeps at most 64 pending local notifications per app, so we plan a
// rolling window and re-plan every time the app opens or content changes.
const IOS_LIMIT = 60; // leave headroom
const WINDOW_DAYS = 14;

function dateAt(dayOffset: number, hour: number, minute: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

// Cancel everything we scheduled, then re-schedule from current settings.
// Daily repeating alarms (and their heads-ups) are scheduled first; dated
// items (devotional titles, Roots classes, scripture and affirmation pop-ups)
// fill the rest of the iOS budget, nearest first.
export async function rescheduleAll({ prompt = false }: { prompt?: boolean } = {}): Promise<boolean> {
  const ok = await registerForNotifications({ prompt });
  if (!ok) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const settings = await getReminderSettings();
  const content = (await getJSON<Partial<ContentBundle>>(KEYS.contentCache)) || {};
  const verses = content.verses && content.verses.length ? content.verses : seedVerses;
  const devotionals = content.devotionals && content.devotionals.length ? content.devotionals : seedDevotionals;
  const reminders = (settings.reminders || []).filter((r) => r.enabled);
  const now = Date.now();
  type Content = Notifications.NotificationContentInput;
  const daily: { content: Content; trigger: Notifications.DailyTriggerInput }[] = [];
  const dated: { when: Date; prio: number; content: Content }[] = [];
  const at = (date: Date): Notifications.DateTriggerInput => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date });
  const every = (hour: number, minute: number): Notifications.DailyTriggerInput => ({ type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute });

  // 1) Prayer / Bible study / personal reminders, each with up to two heads-ups.
  for (const r of reminders) {
    // Prayer reminders carry the Google Meet link so people can join directly.
    const isPrayer = r.prayer === true;
    const kind: HeadsUpKind = isPrayer ? "prayer" : r.study ? "study" : "other";
    const route = isPrayer ? { route: "/prayer", meet: CHURCH.prayerMeetLink } : r.study ? { route: "/study" } : { route: "/(tabs)/grow" };
    const body = isPrayer
      ? `${r.body || "Join morning prayer now."}\nTap to join: ${CHURCH.prayerMeetLink}`
      : r.body || "Pause and turn your heart to Him.";
    daily.push({ content: { title: r.title || "Time with God", body, data: route }, trigger: every(r.hour, r.minute) });
    for (const m of leadOf(r)) {
      const t = minus(r.hour, r.minute, m);
      daily.push({ content: { ...headsUp(kind, r.title || "Time with God", m), data: route }, trigger: every(t.hour, t.minute) });
    }
  }

  // 2) "Dear Christlike" each morning (names that day's devotional) + heads-ups.
  if (settings.devotional !== false) {
    for (const m of leadOf({ lead: settings.devotionalLead })) {
      const t = minus(NOTIFY.devotionalHour, NOTIFY.devotionalMinute, m);
      daily.push({ content: { ...headsUp("devotional", "", m), data: { route: "/devotional" } }, trigger: every(t.hour, t.minute) });
    }
    for (let day = 0; day < WINDOW_DAYS; day++) {
      const when = dateAt(day, NOTIFY.devotionalHour, NOTIFY.devotionalMinute);
      if (when.getTime() <= now) continue;
      const dev = devotionalFor(devotionals, todayKey(when));
      dated.push({ when, prio: 0, content: {
        title: NOTIFY.devotionalTitle || "Dear Christlike 🌅",
        body: dev?.title
          ? `Today: "${dev.title}". Start your day with Jesus.`
          : NOTIFY.devotionalBody || "Start your day with Jesus. Today's devotional is ready for you.",
        data: { route: "/devotional" },
      } });
    }
  }

  // 3) Roots live classes: an hour before, 10 minutes before and at the start.
  if (settings.rootsClass !== false) {
    try {
      const p = courseProgress(await getRoots(), "101");
      if (p?.enrolled) p.course.weeks.forEach((w, i) => {
        const wp = p.weeks[i];
        if (!wp.cls || wp.attended || wp.cls.end < now) return;
        const cls = wp.cls;
        const link = classLink(p.course, w.id);
        const plan: [number, string, string][] = [
          [60, `Roots 101 · Week ${w.n} class in 1 hour`, "Get ready: notes, Bible and a quiet place. Joining from the app marks your attendance."],
          [10, `Roots 101 · Week ${w.n} class in 10 minutes`, "Tap to open Roots and join the class."],
          [0, `Roots 101 · Week ${w.n} class is starting`, `“${w.title}” — join now.`],
        ];
        for (const [m, title, body] of plan) {
          const when = new Date(cls.start - m * 60000);
          if (when.getTime() > now) dated.push({ when, prio: 0, content: { title, body, data: { route: "/roots", meet: link } } });
        }
      });
    } catch { /* Roots not set up */ }
  }

  // 4) Scripture and affirmation pop-ups through the day, at slightly
  //    different minutes each day so they feel natural.
  if (settings.verses !== false) {
    const count = Math.max(0, Math.min(Number(NOTIFY.dailyVerseCount) || 0, 8));
    const startH = Number(NOTIFY.verseWindowStart) || 9;
    const endH = Math.max(startH + 1, Number(NOTIFY.verseWindowEnd) || 21);
    const span = endH - startH;
    const affirm = settings.affirmations !== false;
    let n = dayOfYear() * 7; // rotating start so consecutive days differ
    for (let day = 0; day < WINDOW_DAYS && count > 0; day++) {
      for (let i = 0; i < count; i++) {
        const slot = (span * 60) / count;
        const mins = Math.round(startH * 60 + slot * i + ((dayOfYear() * 37 + day * 53 + i * 71) % Math.max(1, Math.floor(slot * 0.8))));
        const when = dateAt(day, Math.min(22, Math.floor(mins / 60)), mins % 60);
        n++;
        if (when.getTime() <= now) continue;
        const useAffirm = affirm && i % 2 === 1;
        const v = useAffirm ? AFFIRMATIONS[n % AFFIRMATIONS.length] : verses[n % verses.length];
        if (!v?.text) continue;
        dated.push({ when, prio: 1, content: {
          title: useAffirm ? "Speak it over your day ✦" : NOTIFY.verseTitle || "A word for you ✦",
          body: `"${v.text}" — ${v.reference || ""}`.trim(),
          data: { route: "/(tabs)" },
        } });
      }
    }
  }

  let budget = IOS_LIMIT - daily.length;
  for (const d of daily) await Notifications.scheduleNotificationAsync(d);
  dated.sort((a, b) => a.when.getTime() - b.when.getTime() || a.prio - b.prio);
  for (const d of dated) {
    if (budget <= 0) break;
    await Notifications.scheduleNotificationAsync({ content: d.content, trigger: at(d.when) });
    budget--;
  }
  return true;
}

// Fire a quick local test notification (used on the reminders screen).
export async function sendTestNotification(): Promise<boolean> {
  const ok = await registerForNotifications({ prompt: true });
  if (!ok) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Zion ✦",
      body: "Notifications are working. Heaven is cheering you on!",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });
  return true;
}
