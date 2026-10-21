import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { NOTIFY, CHURCH } from "../config";
import { seedVerses } from "../data/seed";
import { getJSON, KEYS } from "./storage";
import type { Content, Settings } from "../types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForNotifications(): Promise<boolean> {
  if (!Device.isDevice) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== "granted") {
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

// Cancel everything we scheduled, then re-schedule from current settings.
export async function rescheduleAll(): Promise<boolean> {
  const ok = await registerForNotifications();
  if (!ok) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const settings: Settings = (await getJSON(KEYS.settings)) || {};
  const content: Partial<Content> = (await getJSON(KEYS.contentCache)) || {};
  const verses = content.verses && content.verses.length ? content.verses : seedVerses;

  // 1) Daily 6am "Dear Christlike" devotional prompt
  if (settings.devotional !== false) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Dear Christlike 🌅",
        body: "Start your day with Jesus. Today's devotional is ready for you.",
        data: { route: "/devotional" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: NOTIFY.devotionalHour,
        minute: NOTIFY.devotionalMinute,
      },
    });
  }

  // 2) Scripture / quote popups sprinkled through the day
  if (settings.verses !== false) {
    const count = Math.min(NOTIFY.dailyVerseCount, 8);
    const span = NOTIFY.verseWindowEnd - NOTIFY.verseWindowStart;
    for (let i = 0; i < count; i++) {
      const hour = NOTIFY.verseWindowStart + Math.floor((span / count) * i) + 1;
      const v = verses[(i * 5 + 3) % verses.length];
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "A word for you ✦",
          body: `"${v.text}" — ${v.reference}`,
          data: { route: "/(tabs)/grow" },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: Math.min(hour, 22),
          minute: 15,
        },
      });
    }
  }

  // 3) Custom reminders (prayer / bible study / personal) from settings.reminders
  const reminders = settings.reminders || [];
  for (const r of reminders) {
    if (!r.enabled) continue;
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
  const ok = await registerForNotifications();
  if (!ok) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Zion ✦",
      body: "Notifications are working. Heaven is cheering you on!",
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
  });
  return true;
}
