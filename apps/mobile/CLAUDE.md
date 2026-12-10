# Zion TCOG Mobile App — project context

Church app for **Zion, The City of God (Zion TCOG)**, Lagos. Lead pastor: Pastor Ayo (Ayomide) Shobowale.
React Native **Expo SDK 58** + Expo Router, Uniwind/Tailwind v4 styling, Firebase Auth + Firestore.
One codebase for iOS and Android.

## Where this code came from
Built in the claude.ai chat **"Building a futuristic church website for Zion TCOG"**
(https://claude.ai/chat/fba9e073-a525-4f10-8ee8-3adb6b9b8b7e), messages 24–41, Oct 19–20 2026.
That chat's final zips (`zion-app-sdk58-uniwind.zip`, `zion-app-firebase.zip`) were saved outside the
downloadable outputs folder, so this folder was **rebuilt** on 2026-11-30:
- Base = `zion-app.zip` from Oct 19 (`_from-claude-chat/zion-app-oct19.zip`).
- Then every Write/Edit from the chat's SDK 58 upgrade (msg 33) and Firebase pass (msg 41) was replayed
  in order — all 47 applied cleanly.
- `package.json` versions were set from the chat's own install output. `package-lock.json` is new.
- `_from-claude-chat/` holds the source transcript JSON, the Oct 19 zip, screen-flow PNGs and the
  original attachments (Firebase brief, SDK 58 `update.md`).

## Version history
1. **Oct 19 — v1 (SDK 52).** Five tabs: Home, Grow (streaks), Sermons, Play, More. Dear Christlike daily
   devotional + 6 AM notification, scripture pop-ups, prayer/Bible-study alarms, weekly updates
   (Google Sheet CSV), sermons (YouTube/Spotify/Apple), Give (UBA tap-to-copy), Bible trivia game,
   leaderboard with top-2 prize.
2. **Oct 19 — changes.** "Good afternoon, [name]. Welcome to Zion" + photo avatar; onboarding (name + photo);
   "Dear Christ" → "Dear Christlike"; devotional gets Confession + Pastor Ayo photo; full leaderboard
   (everyone + your rank); GenZeal event → "Zion at One" anniversary; Join Prayer screen + Google Meet
   link (https://meet.google.com/jwb-wats-mom) inside prayer alarm notifications.
3. **Oct 20 — SDK 58 upgrade** (per `UPGRADE-SDK58-BRIEF.md`): React 19.3, RN 0.88, Uniwind/Tailwind v4
   design language (`DESIGN-LANGUAGE.md`, `global.css`, `src/lib/cn.js`).
4. **Oct 20 — Firebase** (per `FIREBASE-IMPLEMENTATION-BRIEF.md`): email/password accounts, required
   login wall (`app/(auth)`), cloud profiles, shared Firestore leaderboard, progress sync,
   `firestore.rules`, `app.config.js` replaces `app.json`. Needs a dev build (not Expo Go).
   No credentials bundled — see `FIREBASE-SETUP.md`.

## Key files
- `src/config.js` — church info, links, giving, Sheet CSV URLs, notification times.
- `src/data/seed.js`, `src/data/trivia.js` — starter devotionals/verses/trivia.
- `src/lib/` — streaks, notify, leaderboard (Firestore), auth, firebase, profile, content.
- `app/` — screens (Expo Router).

## Work done 2026-11-30 (feedback PDF + full sweep)
All 9 near-term feedback items are implemented; #10 (AI assistant) is long-term and not started.
- **Zion Admin dashboard** (`admin/`, Vite + React + Firebase JS SDK). Admins = docs in `admins/{lowercase email}`.
  Content collections: devotionals (id = date, or auto id for evergreen), updates, sermons, events, verses,
  settings/app. Only `published: true` items are public (firestore.rules).
- **App content** (`src/lib/content.js`) reads Firestore via REST (works before sign-in + in web preview),
  caches offline, falls back to `src/data/seed.js` only when never connected. Settings merge into CHURCH/GIVING/NOTIFY.
- **Notifications** (`src/lib/notify.js`): rolling 14-day schedule; 6 AM alert names that day's devotional;
  verse pop-ups rotate through the bank; default reminders persisted (bug fix); permission asked at onboarding,
  never on cold start; custom personal reminders.
- Official logo from `assets/brand/zion-official-stacked-4500.jpg` (icon, adaptive, notification, splash, favicon, ZionMark).
- Devotional must be scrolled to the end + minimum time before "I've read it"; Bible Study completes only by
  saving "what I studied / what I learnt" (`app/study.jsx`).
- Bible (`app/bible.jsx`, `src/lib/bible.js`, `src/data/kjv/`): KJV offline, search, bookmarks, highlights,
  reference jump; other 5 translations need licences (BIBLE-TRANSLATIONS.md).
- Journal + Sermon Notes (`src/lib/journal.js`) synced to users/{uid}/journal.
- Leaderboard: monthly (`mp_YYYYMM` field) + all-time; game points capped 30/day; lone-member bug fixed.
- Verse Puzzle (`app/puzzle.jsx`), tab transitions, tab-label clipping fix, GenZeal removed.

## Your Tribe (community; was "The Zion family") — built 2026-12-01, functions not yet deployed
- App: `src/lib/community.js` (postActivity via streaks.markHabit hook, feed, Amens, push token, prefs),
  `app/community.jsx`, Home "The Zion family" card, toggles in Reminders. Only first name + activity type shared.
- Server: `functions/` (firebase-functions v7, europe-west2): broadcast big moments (all three, streak ≥7, joined),
  Amen alerts grouped at 1/5/10/25…, nudges 12:00 & 19:00 Africa/Lagos to people who haven't done it,
  caps: 3/day per person, 2 broadcasts/day per actor, quiet 21:30–06:00. Config in settings/app.community (dashboard → Zion family).
- Pushes via Expo push service. Expo project @ziontcog/zion-tcog (id 39e38140-ffce-4ef3-a836-92093083700c) linked in app.config.js. Blaze plan still needed to deploy functions.
- Test: `npm run emulators` then `node scripts/test-community.mjs` (26 checks; emulator writes to pushOutbox instead of sending).

## UI redesign "Golden hour sanctuary" (2026-12-01)
- Real church photos in `assets/photos/` (from ~/zion-3d website + Desktop Nov 15/22 shoots; cropped to remove
  "ZION"/"The Fellowship"/"GenZeal" overlays). `src/components/PhotoHero.js`: PhotoHero, PhotoBox, Backdrop, GlassButton.
- `src/theme.js`: `accents` (ember, rose, plum, sky, teal, violet, parchment, ink) + `dayMood()` time-of-day tints.
- Home hero tinted by time of day; Today's walk card; photo devotional & family cards; coloured quick actions.
- Sermon notes rebuilt as a notebook (ticket, blocks: point/scripture-with-KJV/quote/note, My response checklist, 8s autosave).
- Bible paper (parchment) reading mode; vivid game cards; photo heroes on Grow, Sermons, More, Devotional, Prayer,
  Give, Zion family; photo backdrop on sign-in/up/onboarding; tinted headers on Journal/Study/Reminders; gold leaderboard.

## Round 2 redesign (2026-12-01)
- **Themes:** `src/theme.js` PALETTES.dark ("Night shade" green #07110C) and PALETTES.light ("Zion gold" #F4E9D2).
  `colors` is mutable; `applyTheme(mode)`; every stylesheet is `themed(() => ({...}))` (recomputed on switch).
  `src/lib/ThemeContext.jsx` persists `zion.theme`; `<Stack key={mode}>` remounts. Toggle: More (sun/moon) and Profile → Appearance.
  `onPhoto` = fixed light text on photos; `colors.scrim` always dark; `colors.onAccent` = text on gold.
- **Vision art:** `scripts/vision-art.py` → `assets/vision/vision-{dawn,day,dusk,night}.jpg` (city on a hill); Home hero
  uses `VISION[dayMood().key]`, greeting in the hero's `top` slot. Verse card opens the Bible tab at that reference.
- **Your Tribe:** reactions per activity type (`REACTIONS` in community.js: 👋 wave, 🔥 hype, 🙌 celebrate, ✨ cheer,
  💡 inspired, 🙏 pray with); still stored under `activity/{id}/amens/{uid}`. Avatars: 96px base64 JPEG in `profiles/{uid}`
  (`publishAvatar`, `avatarsFor`) — needs the updated firestore.rules deployed.
- **Bible tab** (raised gold, 3rd of 6) → `app/(tabs)/bible.jsx`. Translations BSB/NHEB/ASV (see BIBLE-TRANSLATIONS.md), Compare sheet, VerseStory share card.
- Redesigned: Leaderboard ("The Faithful": standing card, avatars), Bible Trivia (violet game palette, timer ring, combo, stars),
  Journal (photo hero + stats, write cards, month-grouped timeline). New copy: Daily Altar, Zion Pulpit, Zion Bulletin, Word Games.
  Sermons hero photo = pastor at the pulpit (`assets/photos/sermons-preacher.jpg`).

## Round 3 (2026-12-01)
- Home hero = `assets/vision/home-vision.jpg` (Canva AI image: young people, arms raised to a golden sunrise; design
  "Full-bleed sunset landscape Instagram post" in the owner's Canva). Currently a 3× upscale of a 387px preview —
  replace with the full 1824×2272 download from Canva. Headline rotates every 3 h from `HEADLINES` in `app/(tabs)/index.jsx`.
- "Dear Christlike" wordmark: owner-supplied artwork cut out of its black background → `assets/brand/dear-christlike-{gold,ink}.png`
  (ink = dark green version for light backgrounds). On the Home devotional card and big on the devotional hero.
- Photos: devotional card = `devotional-community.jpg` (Nov 29 group selfie), devotional page = `devotional-pastor.jpg`
  (Nov 29 DSC07067), Sermons = Nov 15 original DSC03081, Grow = `grow-worship.jpg` (Nov 15 original DSC03092).
- Story sharing: `src/components/VerseStory.jsx` default export `StoryShare` (kind verse | devotional | study), 1080×1920 PNG
  via view-shot + expo-sharing; buttons on Bible, devotional (hero + bottom) and Bible study.
- Home Tribe overview (`TribeOverview`): faces + "N people showed up today", read/studied/prayed counts, 4 latest moments with inline reactions.
- Renames: Give → Partner; The Faithful → "Top of the Tribe · Leaderboard"; Zion Bulletin → "Happening at Zion";
  Zion Pulpit → "Fresh Fire". Sermons icon = microphone. (Coloured icon tiles were tried and reverted at the owner's request.)

## Round 4 (2026-12-01) — sharing + poster
- Devotional header = `assets/photos/devotional-pastor.jpg` (owner's cut-out portrait on poster green with gold glow);
  byline photo `src/assets/pastor-ayo.jpg` from the same portrait; header height 440.
- "Full devotional" share poster (`Poster` in `src/components/VerseStory.jsx`), modelled on the church's Dear Christlike
  flyers: `assets/poster/{bg.jpg,parchment.png}` (from `scripts/poster-textures.py`), `pastor-cutout.png`, `app-qr.png`
  (QR → https://zion-tcog.web.app/app). Text auto-sizes; long devotionals end with "…" + "Read the full devotional…".
- Share screen is a full-screen layer (not RN Modal — iOS share sheets fail from inside Modal). Share text/image show a
  message on failure; web: Web Share → download picture / copy text (needs `html2canvas-pro`, installed).
- `ShareStoryButton` (WhatsApp/Instagram/Facebook marks) on devotional + Bible study.
- Public page `admin/public/app.html` (rewrite `/app` in firebase.json): store buttons + today's devotional from Firestore REST.
  **Not deployed yet** — `cd admin && npx vite build && cd .. && npx firebase deploy --only hosting --project zion-tcog`.

## Local testing
- `npm run emulators` (Java at ~/.local/jdk) → Firestore 8080 / Auth 9099, project demo-zion.
  `npm run seed:emulator` creates test admin admin@zion.test / zion-test-1234 (emulator only).
- `.env.local` (app) and `admin/.env.local` point at the emulator. App web preview: `npx expo start --web`;
  dashboard: `cd admin && npx vite` (port 5180). No iOS simulator on this Mac (no Xcode).

## Live (2026-12-01)
- Firebase project **zion-tcog** (Spark plan, Firestore europe-west2, Email/Password auth). Owner: ayomidesongs01@gmail.com.
- Rules deployed; first admin = admins/ayomidesongs01@gmail.com. Dashboard live at **https://zion-tcog.web.app**
  (redeploy: `cd admin && npx vite build && cd .. && npx firebase deploy --only hosting`).
- App `.env` → EXPO_PUBLIC_FIREBASE_PROJECT_ID=zion-tcog; google-services.json + GoogleService-Info.plist in repo root
  (git-ignored). Emulator settings kept in `.env.emulator` / `admin/.env.emulator`.

## Still to do before launch
- Development build on a real phone to test alarms, haptics, photo picker, Meet deep link.
- Licences for NKJV/ESV/NIV/NLT/NASB if wanted. Deploy firestore.rules (profiles collection). Push "send to everyone" needs Cloud Functions (Blaze plan).

## Related
Website: `~/zion-3d` (React + Vite + Three.js 3D city). Brand: forest green #3C4D45, champagne sand #E9CE9F,
fonts Fraunces + Space Grotesk.
