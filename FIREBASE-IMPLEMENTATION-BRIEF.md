# Agent task: add Firebase Auth and Firestore to Zion

Implement this in the Zion TCOG Expo Router app. The goal is email/password sign-up and login, persistent signed-in sessions, a Firestore user profile, and a shared Firestore leaderboard that replaces the Google Apps Script endpoint. Keep local notifications on `expo-notifications`; do not add Firebase Messaging.

## First response: establish the Firebase project

Before installing packages or editing Firebase configuration, ask the user:

> Do you already have a Firebase project for Zion, or would you like me to create one for you? If it exists, what are the **absolute local paths** to its Android `google-services.json` and iOS `GoogleService-Info.plist` files? If you want me to create the project, which Google account or organization should own it, and what project name should I use?

Wait for the project choice before creating anything in Firebase. If the user asks you to create the project and you have access to their Firebase account, create the project, register Android and iOS apps using `org.ziontcog.app` for both identifiers, enable Email/Password Auth and Cloud Firestore, and obtain the two platform config files. If you cannot access Firebase Console or create the project, give the user the exact Console steps and continue with code that does not depend on those files. If the project already exists, request any missing file paths and confirm the registered identifiers match `org.ziontcog.app`.

Verify both files before copying them to the project root (or referencing their paths in Expo config). Do not fabricate placeholder credentials. The project's `.gitignore` already excludes both filenames; confirm they remain untracked. If only one platform's file is available, complete independent code work but clearly mark the other platform's native build as pending.

## Native setup

1. Check `package.json` first. If absent, install `@react-native-firebase/app` (required base module), `@react-native-firebase/auth`, and `@react-native-firebase/firestore`. Install `expo-dev-client` and `expo-build-properties` if absent. Use Expo-compatible versions. This repo already has these packages as of this brief, so avoid reinstalling needlessly.
2. Connect the supplied files through `expo.ios.googleServicesFile` and `expo.android.googleServicesFile`. This repo's `app.config.js` already detects root-level files and adds the `@react-native-firebase/app` and `@react-native-firebase/auth` config plugins plus iOS `useFrameworks: "dynamic"` for RNFirebase's default Swift Package Manager setup. Check that generated Expo config resolves correctly after placing the files. Firestore has no separate config plugin here.
3. Keep the `development` profile in `eas.json`. React Native Firebase needs a rebuilt native development client; Expo Go cannot load it. If building with EAS, replace the placeholder EAS project ID only with the user's actual project ID. Do not run a release build until the app and rules are ready.
4. In Firebase Console, enable **Email/Password** Authentication and create Cloud Firestore if the project does not already have them. Tell the user the exact Console steps that require access to their Firebase project; do not claim these services were enabled from code.

## Auth and profile flow

- Build sign-up, login, password reset, and sign-out screens/actions using the current React Native Firebase modular Auth API. Validate inputs, show useful Firebase error messages, disable repeated submissions, and never store passwords in AsyncStorage or Firestore.
- Listen to `onAuthStateChanged` from the app root so the existing session restores on launch. Route signed-out users to auth and signed-in users to the existing onboarding/tabs without navigation flashes or loops. Preserve the Expo splash behavior and notification deep links.
- Use the Firebase Auth UID as the identity everywhere. The current `app/onboarding.jsx` and `app/profile.jsx` generate a local `u-*` ID and save names in `KEYS.profile`; replace that ID for authenticated users. On first sign-up, create `users/{uid}` with display name, email if appropriate, and timestamps. Keep later name edits in sync with Firestore and local cache. Do not sync a local `file://` photo URI as if other devices could display it; leave photos local until cloud image storage is explicitly requested.
- Decide and implement a clear one-time migration for existing on-device profiles and progress. Do not silently overwrite a returning account's cloud data with an old phone's local data. Preserve the existing local notification preferences.
- If web remains supported, add and configure the Firebase web app needed by RNFirebase's web fallback, or keep Firebase-only routes from breaking the web build and document that limitation. Do not embed private server credentials in the client.

## Firestore leaderboard migration

Read `leaderboard-apps-script.gs` before changing the leaderboard. Its sheet row is `id | name | points | streak | updated`; `doPost` upserts by `id`, and `doGet` sorts by descending `points` and returns the top 100. Preserve that visible behavior in Firestore:

| Apps Script field | Firestore field | Source |
| --- | --- | --- |
| `id` | document ID / `uid` | Firebase Auth UID |
| `name` | `name` | User profile display name |
| `points` | `points` | Existing `src/lib/streaks.js` total |
| `streak` | `streak` | Existing `summary().current` |
| `updated` | `updatedAt` | Firestore server timestamp |

- Use `leaderboard/{uid}` documents for the shared standings, query by `points` descending with a limit of 100, and compute display ranks consistently. Keep the existing prize note. Handle empty, loading, offline, and permission-error states without showing fabricated peers as real members.
- Replace `src/lib/leaderboard.js` Google Sheets `fetch`/`syncMyScore` path with Firestore writes and reads. Update `app/leaderboard.jsx`, `app/profile.jsx`, and the existing score-changing call sites in `app/devotional.jsx`, `app/prayer.jsx`, `app/game.jsx`, and `app/(tabs)/grow.jsx` as needed. Avoid duplicate writes and stale listeners. Update `LEADERBOARD.md`, `README.md`, and `src/config.js` so they no longer instruct users to deploy the Apps Script for the active backend. Keep the old script only as an archived reference if it is still useful.
- Make the leaderboard document ID the UID so each account has one row, even when the display name changes. Do not migrate Google Sheet rows by matching names: names are not stable identifiers. If historical sheet data must be imported, ask for an explicit mapping/export plan.

## Security boundary

Add Firestore Security Rules alongside the app code and test them with allowed and denied access. A user may read the public leaderboard and edit only their own profile. If this first release lets the mobile client submit its own `points` and `streak`, restrict writes to `leaderboard/{request.auth.uid}`, validate types and ranges, and label scores **unverified** in the implementation/report. The current app awards points on-device, so owner-only rules cannot prove a score is genuine. Do not call the top two official prize winners based on client-writable scores. Before awarding prizes, move score calculation/approval to trusted server code or a manual verification process and make official leaderboard score writes server-only.

## Done when

- Sign-up, login, session restore, password reset, and sign-out work on iOS and Android development builds.
- New and existing signed-in users see the correct profile; names persist through Firestore. No user's local data is attached to another account.
- Two test accounts produce two real leaderboard rows, ordered by points, with no sample names or Google Sheets endpoint in the active flow. Verify owner-only writes and signed-out denials against Firestore Rules.
- Existing Expo notification behavior still works. `npx expo-doctor` and iOS/Android export pass; test native builds and auth/Firestore behavior on devices or emulators. Report any untested platform and any Firebase Console step still required.

Official setup references: [React Native Firebase](https://rnfirebase.io/), [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/), [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started).
