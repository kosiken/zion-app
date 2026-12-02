import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { NOTIFY, CHURCH } from "../config";
import { seedVerses, seedDevotionals } from "../data/seed";
import { devotionalFor } from "./content";
import { todayKey, dayOfYear } from "./dates";
import { getJSON, setJSON, KEYS } from "./storage";
import type { ContentBundle } from "./content";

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
}
/** Saved at KEYS.settings. */
export interface ReminderSettings {
  reminders: Reminder[];
  devotional: boolean;
  verses: boolean;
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
export const DEFAULT_REMINDERS: Reminder[] = [
  { id: "morning-devotion", title: "Morning Devotion Prayer", body: "Start your day with Jesus — join us live.", hour: 6, minute: 0, enabled: true, prayer: true },
  { id: "morning-prayer", title: "Personal Prayer", body: "Begin the day in His presence.", hour: 6, minute: 30, enabled: true, prayer: true },
  { id: "bible-study", title: "Bible Study", body: "Open the Word and feed your spirit.", hour: 19, minute: 0, enabled: true, study: true },
  { id: "evening-prayer", title: "Evening Prayer", body: "End the day giving thanks.", hour: 21, minute: 30, enabled: false, prayer: true },
];

export async function getReminderSettings(): Promise<ReminderSettings> {
  const s = (await getJSON<Partial<ReminderSettings>>(KEYS.settings)) || {};
  let changed = false;
  if (!Array.isArray(s.reminders)) { s.reminders = DEFAULT_REMINDERS; changed = true; }
  if (s.devotional === undefined) { s.devotional = true; changed = true; }
  if (s.verses === undefined) { s.verses = true; changed = true; }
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
  const at = (date: Date): Notifications.DateTriggerInput => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date });
  let budget = IOS_LIMIT - reminders.length;

  // 1) "Dear Christlike" devotional prompt, each morning for the next 14 days,
  //    naming that day's devotional.
  if (settings.devotional !== false) {
    for (let day = 0; day < WINDOW_DAYS && budget > 0; day++) {
      const when = dateAt(day, NOTIFY.devotionalHour, NOTIFY.devotionalMinute);
      if (when.getTime() <= now) continue;
      const dev = devotionalFor(devotionals, todayKey(when));
      await Notifications.scheduleNotificationAsync({
        content: {
          title: NOTIFY.devotionalTitle || "Dear Christlike 🌅",
          body: dev?.title
            ? `Today: "${dev.title}". Start your day with Jesus.`
            : NOTIFY.devotionalBody || "Start your day with Jesus. Today's devotional is ready for you.",
          data: { route: "/devotional" },
        },
        trigger: at(when),
      });
      budget--;
    }
  }

  // 2) Scripture pop-ups through the day — a different verse every time,
  //    drawn from the scripture bank posted in the dashboard.
  if (settings.verses !== false) {
    const count = Math.max(0, Math.min(Number(NOTIFY.dailyVerseCount) || 0, 8));
    const startH = Number(NOTIFY.verseWindowStart) || 9;
    const endH = Math.max(startH + 1, Number(NOTIFY.verseWindowEnd) || 21);
    const span = endH - startH;
    let n = dayOfYear() * 7; // rotating start so consecutive days differ
    for (let day = 0; day < WINDOW_DAYS && count > 0; day++) {
      for (let i = 0; i < count && budget > 0; i++) {
        const hour = Math.min(startH + Math.floor((span / count) * i + span / count / 2), 22);
        const when = dateAt(day, hour, 15);
        n++;
        if (when.getTime() <= now) continue;
        const v = verses[n % verses.length];
        if (!v?.text) continue;
        await Notifications.scheduleNotificationAsync({
          content: {
            title: NOTIFY.verseTitle || "A word for you ✦",
            body: `"${v.text}" — ${v.reference || ""}`.trim(),
            data: { route: "/(tabs)" },
          },
          trigger: at(when),
        });
        budget--;
      }
    }
  }

  // 3) Custom reminders (prayer / bible study / personal) — repeat daily.
  for (const r of reminders) {
    // Prayer reminders carry the Google Meet link so people can join directly.
    const isPrayer = r.prayer === true;
    const body = isPrayer
      ? `${r.body || "Join morning prayer now."}\nTap to join: ${CHURCH.prayerMeetLink}`
      : r.body || "Pause and turn your heart to Him.";
    await Notifications.scheduleNotificationAsync({
      content: {
        title: r.title || "Time with God",
        body,
        data: isPrayer
          ? { route: "/prayer", meet: CHURCH.prayerMeetLink }
          : r.study
          ? { route: "/study" }
          : { route: "/(tabs)/grow" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: r.hour,
        minute: r.minute,
      },
    });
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
