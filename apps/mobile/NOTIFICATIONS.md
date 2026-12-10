# Notifications & alarms

The app schedules everything **on each person's phone** — so it works offline, costs nothing, and
needs no server.

## What's scheduled automatically
- **6:00 AM "Dear Christlike"** — a daily nudge to read the devotional and start the day with Jesus.
- **Scripture pop-ups** — short verses sprinkled through the day to stir people up.
- **Prayer / Bible-study / personal alarms** — each person sets their own times in the app
  (Reminders, on the More tab).
- **Two heads-ups before every reminder** (and before the devotional) so people can prepare —
  30 and 10 minutes before by default (`DEFAULT_LEAD` in `src/lib/notify.ts`); each reminder's two
  times can be changed on the Reminders screen (0–120 minutes).
- **Faith affirmations** (`src/data/affirmations.ts`) alternate with the scripture pop-ups.
- **Roots class reminders** — 60 min, 10 min and at the start of each Roots 101 live class.

Every time the app opens, `rescheduleAll()` re-plans the next 14 days: daily repeating reminders
and heads-ups first, then dated items (devotional prompts, Roots classes, verses, affirmations),
nearest first, cut to iOS's limit of 64 pending notifications.

People control all of these with simple toggles on the **Reminders** screen. On first launch the
phone asks permission to send notifications.

## Changing the defaults
In **`src/config.js`**, the `NOTIFY` section controls the 6 AM time, how many verse pop-ups per
day, and the hours they appear:
```js
export const NOTIFY = {
  devotionalHour: 6, devotionalMinute: 0,
  dailyVerseCount: 3, verseWindowStart: 9, verseWindowEnd: 21,
};
```

## (Optional later) Sending a push to EVERYONE at once
Local notifications can't be triggered by you remotely. If you later want to broadcast an
announcement ("Service starts in 1 hour!") to every installed phone, you'll add **Expo Push
Notifications** (free):
1. In `app.json`, Expo already includes the notifications plugin.
2. Collect each device's Expo push token (a few lines of code — ask your developer to enable the
   `registerForPushNotificationsAsync` token step, which is stubbed in `src/lib/notify.js`).
3. Send from Expo's free push tool or a tiny script.

This isn't required for launch — the daily spiritual reminders all work without it.
