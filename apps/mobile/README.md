# Zion TCOG — Mobile App (iOS & Android)

A complete church app for **Zion, The City of God**, built with **React Native (Expo)** so one
codebase runs on both iOS and Android.

> Vision: *Till all men see and know Jesus.* · Mission: *Raising perfect men in Christ.*

---

## What's inside

| Feature | Where | Status |
|---|---|---|
| **Weekly updates** (news, gist, stories) | Home + More | ✅ Live (from the Zion Admin dashboard) |
| **Dear Christlike** daily devotional + reader | Home → Devotional | ✅ Live |
| **6:00 AM devotional notification** | Reminders | ✅ Local notifications |
| **Scripture pop-ups** through the day | Reminders | ✅ Local notifications |
| **Prayer / Bible-study / personal alarms** | Reminders | ✅ Customisable times |
| **Accounts** (email/password sign-in) | Sign in / Sign up | ✅ Firebase Auth (needs setup) |
| **Streaks** (devotional, Bible study, prayer) | Grow | ✅ Live, syncs to your account |
| **Leaderboard** + 🏆 top-2 prize | Leaderboard | ✅ Shared via Cloud Firestore (needs setup) |
| **Sermons** (YouTube, Spotify, Apple) | Sermons | ✅ Live |
| **Giving** (bank details + tap-to-copy) | Give | ✅ Live |
| **Bible Trivia game** (feeds points, max 30 a day) | Play → Game | ✅ Live |
| **Verse Puzzle** (scriptures from the bank) | Play → Verse Puzzle | ✅ Live |
| **Holy Bible** (KJV offline · search · bookmarks · highlights) | Home → Bible, More | ✅ Live |
| **Bible Study** (log what you studied & learnt to complete it) | Grow → Bible Study | ✅ Live |
| **My Journal** (Bible studies + sermon notes, synced) | Home → Journal, Grow, More | ✅ Live |
| **Sermon Notes** (autosave during live services) | Sermons → Notes | ✅ Live |
| **Zion Admin dashboard** (post devotionals, updates, sermons, events, scriptures, settings) | `admin/` | ✅ Live — see `admin/README.md` |

Everything works offline on-device the moment you run it. Three optional setup steps make it
fully live for the whole church — all free, all in your Google account. See the guides below.

---

## Run it on your phone

This app now uses **native Firebase** modules (accounts + shared leaderboard),
so **Expo Go can't load it** — you need a development build:

1. Install **Node.js 18+** on your computer (nodejs.org).
2. Set up Firebase once — see **FIREBASE-SETUP.md** (download the two
   credential files, enable Auth + Firestore, deploy the rules).
3. Build and run a development client:
   ```bash
   npm install
   npx eas build --profile development --platform android   # or ios
   npx expo start --dev-client
   ```
4. Install the dev build on your device/emulator and open it.

> Notifications and the 6 AM alarm only fire on a real device (not the simulator).
>
> If you just want to preview the UI before setting up Firebase, the app still
> runs — it shows a "Firebase isn't configured yet" screen instead of sign-in.

---

## Setup guides

1. **FIREBASE-SETUP.md** — **required** for accounts and the shared leaderboard.
   Create the Firebase project, add the two credential files, enable
   Email/Password Auth + Firestore, and deploy the security rules.
2. **admin/README.md** — the Zion Admin dashboard where the team posts the daily devotional,
   weekly updates, sermons, events, the scripture bank and app settings.
   Point the app at your Firebase project with `EXPO_PUBLIC_FIREBASE_PROJECT_ID` in `.env`.
3. **LEADERBOARD.md** — how the Firestore leaderboard works and how to pick the monthly winners
   (the old Google Apps Script path is retired; kept only as an archived reference).
4. **NOTIFICATIONS.md** — how the alarms work, and (optional) how to send a push to everyone at
   once for big announcements.

Then **BUILD-AND-PUBLISH.md** walks you through turning this into real installable apps on the
App Store and Google Play (needs an Apple Developer account $99/yr and Google Play $25 one-time —
those are Apple's/Google's fees, not ours).

---

## Where to change things

Everything you'd want to edit lives in **`src/config.js`** — church info, links, giving details,
Google Sheet URLs, notification times, leaderboard. You rarely need to touch anything else.

- Starter devotionals/verses/trivia: `src/data/`
- Colours & fonts: `src/theme.js`
- Screens: `app/` (Expo Router — each file is a screen)

Built with care for Zion. ✦
