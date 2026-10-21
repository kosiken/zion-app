# Firebase setup for Zion

The mobile app has React Native Firebase App, Auth, and Firestore packages and an Expo development-build profile. Email/password sign-up, login, password reset, session restore, and logout are wired to Firebase Auth. The trivia game reads published questions from Firestore; profile and leaderboard data access remain local or on the existing optional Google Sheets endpoint. The trivia CMS is described in [CMS.md](CMS.md).

## Connect the native apps

1. Create or choose a Firebase project. Register an Android app with package name `org.ziontcog.app` and an iOS app with bundle ID `org.ziontcog.app`.
2. Download `google-services.json` for Android and `GoogleService-Info.plist` for iOS. Put both in `apps/mobile/`. These files are ignored by Git. `apps/mobile/app.config.js` detects them and enables the React Native Firebase App and Auth config plugins; Firestore needs no separate config plugin.
3. In Firebase Console, enable **Email/Password** Authentication. Create a Cloud Firestore database and review `firestore.rules` before deploying trivia reads. The app uses the Firebase Auth UID to scope local profile and progress data.
4. Replace the placeholder `extra.eas.projectId` in `apps/mobile/app.json` with the actual EAS project ID if building through EAS. From `apps/mobile/`, install a development build with `eas build --profile development --platform ios` / `--platform android`, or use `npx expo prebuild --clean` and `npx expo run:ios` / `npx expo run:android` with local native toolchains. Rebuild the client after adding the config files or changing native packages. Expo Go cannot run React Native Firebase.

The app's `expo-notifications` implementation stays in place. This setup does not add Firebase Cloud Messaging.

## Recommended data boundary

- `users/{uid}`: member-controlled display name and metadata. Keep the local photo URI on the device; a `file://` URI cannot be shared across devices. Use cloud storage only if cross-device photos become a requirement.
- `users/{uid}/private/...`: personal preferences and progress if cross-device sync is needed. Keep local storage until the migration behavior is defined.
- Public leaderboard: read from a separate collection of server-maintained score documents. Do not let mobile clients write their own prize-bearing points or ranks directly; the current `apps/mobile/src/lib/streaks.ts` calculates them locally and would be easy to alter.

The existing leaderboard still uses sample names or the optional Google Sheets endpoint. The profile name is saved to Firebase Auth's display name; the photo and progress remain on-device under UID-scoped keys. Pre-auth local data is preserved but is not automatically assigned to a Firebase account. Trivia questions are editable through the CMS; the next shared-data step is Firestore profile and leaderboard data with appropriate rules.

## Before release

Check sign-in persistence, password reset, sign-out, published trivia reads, and startup without network on real iOS and Android development builds. Test allowed and denied Firestore reads/writes against the deployed rules. The mobile app's web target still shows a native-build notice instead of sign-in; the CMS has its own Firebase web-app configuration.
