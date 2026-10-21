# Firebase setup for Zion

The mobile app has React Native Firebase App, Auth, and Firestore packages and an Expo development-build profile. Email/password sign-up, login, password reset, session restore, and logout are wired to Firebase Auth. Content, trivia and the leaderboard read published data from Firestore. The trivia CMS is described in [CMS.md](CMS.md).

## Connect the native apps

1. Create or choose a Firebase project. Register an Android app and an iOS app using the package name / bundle ID in `apps/mobile/app.config.js`.
2. Download `google-services.json` for Android and `GoogleService-Info.plist` for iOS. Put both in `apps/mobile/`. These files are ignored by Git. `apps/mobile/app.config.js` detects them and enables the React Native Firebase App and Auth config plugins (plus `expo-build-properties` with dynamic iOS frameworks); Firestore needs no separate config plugin.
3. In Firebase Console, enable **Email/Password** Authentication. Create a Cloud Firestore database and review `firestore.rules` before deploying. The app uses the Firebase Auth UID to scope local profile and progress data.
4. Set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env.local` to the CMS host (trivia scoring API). If building through EAS, check `extra.eas.projectId` in `apps/mobile/app.config.js`. From `apps/mobile/`, install a development build with `eas build --profile development --platform ios` / `--platform android`, or use `npx expo prebuild --clean` and `npx expo run:ios` / `npx expo run:android` with local native toolchains. Rebuild the client after adding the config files or changing native packages. Expo Go cannot run React Native Firebase (and does not support SDK 58).

The app's `expo-notifications` implementation stays in place. This setup does not add Firebase Cloud Messaging.

## Mobile web

`npx expo start --web` / `expo export --platform web` can't use React Native Firebase, so `apps/mobile/src/lib` is platform-split: `*.native.ts` (iOS/Android) use `@react-native-firebase/*`, `*.web.ts` use the Firebase JS SDK (`firebase`, pinned to the same version React Native Firebase bundles) via `src/lib/firebase.web.ts`. Pure mapping/sorting/scoring logic lives in `*.shared.ts` and `firebase-shared.ts`, used by both.

1. In Firebase Console, register a **Web app** in the same project and copy its config into `apps/mobile/.env.local`:
   `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`. Restart Metro after changing them.
2. Under Authentication > Settings > **Authorized domains**, `localhost` is listed by default; add the domain the web build is deployed to.
3. Trivia scoring uses `EXPO_PUBLIC_API_URL` as on native; the CMS `/api/trivia/attempts` route sends `Access-Control-Allow-Origin: *` and answers `OPTIONS`, so browser origins work.

If any `EXPO_PUBLIC_FIREBASE_*` value is missing, the web build falls back: sign-in shows a notice, content comes from the cache/seed, trivia offers only the bundled practice set, and the leaderboard is hidden.

## Recommended data boundary

- `users/{uid}`: member-controlled display name and metadata. Keep the local photo URI on the device; a `file://` URI cannot be shared across devices. Use cloud storage only if cross-device photos become a requirement.
- `users/{uid}/private/...`: personal preferences and progress if cross-device sync is needed. Keep local storage until the migration behavior is defined.
- Public leaderboard: read from a separate collection of server-maintained score documents. Do not let mobile clients write their own prize-bearing points or ranks directly; the current `apps/mobile/src/lib/streaks.ts` calculates them locally and would be easy to alter.

The existing leaderboard still uses sample names or the optional Google Sheets endpoint. The profile name is saved to Firebase Auth's display name; the photo and progress remain on-device under UID-scoped keys. Pre-auth local data is preserved but is not automatically assigned to a Firebase account. Trivia questions are editable through the CMS; the next shared-data step is Firestore profile and leaderboard data with appropriate rules.

## Before release

Check sign-in persistence, password reset, sign-out, published trivia reads, and startup without network on real iOS and Android development builds. Test allowed and denied Firestore reads/writes against the deployed rules. The mobile app's web target shows a native-build notice instead of sign-in and uses bundled content only; the CMS has its own Firebase web-app configuration.
