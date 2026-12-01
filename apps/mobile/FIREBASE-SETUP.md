# Firebase setup — Zion TCOG

This app uses **Firebase Auth** (email/password accounts) and **Cloud
Firestore** (user profiles + the shared leaderboard). It uses the native
**React Native Firebase** SDK, so there is **no API key to paste into the
code** — configuration comes from two credential files you download from the
Firebase Console and place in the project root.

> **Nothing secret is committed.** `google-services.json` and
> `GoogleService-Info.plist` are already in `.gitignore`. The app's dynamic
> config (`app.config.js`) wires Firebase in *only when those files are
> present*, and the app shows a friendly "Firebase isn't configured yet" screen
> otherwise — it never crashes and never ships fake credentials.

---

## 1. Create (or open) the Firebase project

1. Go to <https://console.firebase.google.com/> and sign in with the Google
   account that should own Zion's project.
2. **Add project** → name it e.g. `Zion TCOG`. Google Analytics is optional.

## 2. Register the apps (both use the same identifier)

The app's bundle/package id is **`org.ziontcog.app`** for both platforms.

**Android**
1. Project overview → **Add app** → Android.
2. Package name: `org.ziontcog.app`.
3. Download **`google-services.json`**.

**iOS**
1. Project overview → **Add app** → iOS.
2. Bundle ID: `org.ziontcog.app`.
3. Download **`GoogleService-Info.plist`**.

## 3. Place the files

Put both files in the **project root** (next to `app.config.js`):

```
zion-app/
├── google-services.json         ← Android
├── GoogleService-Info.plist     ← iOS
├── app.config.js
└── ...
```

`app.config.js` detects them automatically and adds the
`@react-native-firebase/app` + `@react-native-firebase/auth` config plugins,
sets `expo.ios.googleServicesFile` / `expo.android.googleServicesFile`, and
enables iOS static frameworks. If only one platform's file is present, only that
platform is wired up (the other is left pending).

> These files are git-ignored. Each developer downloads their own copy; they are
> never committed.

## 4. Enable Auth and Firestore (Console, requires project access)

These steps happen **in the Firebase Console** — they cannot be done from app
code:

1. **Authentication** → Get started → **Sign-in method** → enable
   **Email/Password**.
2. **Firestore Database** → **Create database** → start in **production mode**
   → pick a region close to your users.

## 5. Deploy the security rules

The rules live in [`firestore.rules`](./firestore.rules). Deploy them either way:

- **Console:** Firestore Database → **Rules** tab → paste the contents of
  `firestore.rules` → **Publish**.
- **CLI:** `npm i -g firebase-tools` → `firebase login` →
  `firebase deploy --only firestore:rules` (with a `firebase.json` pointing at
  `firestore.rules`).

What the rules enforce:
- Signed-in users can **read** the leaderboard.
- A user can **write only their own** `leaderboard/{uid}` row and `users/{uid}`
  profile, with type/range validation on name/points/streak.
- Everything else is denied.

## 6. Build a development client (Expo Go will NOT work)

React Native Firebase needs native modules, so you must build a dev client:

```bash
# one-time: log in and set your real EAS project id
npx eas login
# replace REPLACE_WITH_YOUR_EAS_PROJECT_ID in app.config.js (extra.eas.projectId)

# build the development client
npx eas build --profile development --platform android
npx eas build --profile development --platform ios
```

Install the dev build on a device/emulator, then run the JS:

```bash
npx expo start --dev-client
```

## 7. Verify

- Create an account on the **Sign up** screen → you land on onboarding → tabs.
- Earn points (devotional, prayer, a game, a habit) → open **Leaderboard** →
  your row appears with your name and score.
- Create a **second** account on another device/emulator → both rows show,
  ordered by points, with no sample names.
- Sign out (Profile → Sign out) → you return to the sign-in screen. Sign back in
  → your streak and leaderboard spot are still there.
- In the Firestore console, confirm `users/{uid}` and `leaderboard/{uid}` docs
  exist and that a signed-out client is denied by the rules.

---

## Important: scores are **unverified**

Points and streaks are calculated **on each person's device**, so the client
writes its own score. The security rules restrict writes to the owner and
validate ranges, but they **cannot prove a score is genuine**. Do **not** award
real prizes purely from these numbers. Before any official prize:

- Move score calculation/approval to **trusted server code** (e.g. a Cloud
  Function that validates activity), and make the leaderboard score fields
  **server-only**, **or**
- Use a **manual verification** step before confirming winners.

The leaderboard screen already labels scores as not independently verified.

## Notes & limitations

- **Photos stay local.** A profile photo is a `file://` URI on the device; it
  is never written to Firestore (it wouldn't load on other devices). Cloud photo
  storage can be added later if you want avatars to sync.
- **No Firebase Messaging.** Notifications remain on `expo-notifications`
  (local). This setup does not add push via Firebase.
- **Web.** The app still builds for web, but the native Firebase modules don't
  run there; Firebase-gated screens show the "not configured" notice on web
  rather than breaking the build. Add a Firebase **Web app** + JS config if you
  later want full web auth.
- **Migration.** A returning account's cloud profile is the source of truth and
  is never overwritten by an old device's local data. Old on-device `u-*` ids
  are replaced by the Firebase UID on first sign-in. Local notification
  preferences are preserved.
