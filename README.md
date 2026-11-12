# Zion

Zion is an npm-workspaces monorepo with two apps:

| Workspace | Purpose |
| --- | --- |
| `apps/mobile` | Expo iOS/Android church app |
| `apps/cms` | Web editor for Bible trivia questions |

Firebase Auth signs members and editors in. Firestore stores published trivia questions. Firebase Hosting is configured to serve the CMS. The mobile app keeps its existing local habit progress and Expo notifications; trivia scores feed a Firestore leaderboard scored by the CMS API.

## Local development

Install dependencies with Bun from the repository root so the committed dependency patches are applied:

```bash
bun install --frozen-lockfile
```

For the mobile app, put `google-services.json` and (for iOS) `GoogleService-Info.plist` in `apps/mobile/`, set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env.local`, then run:

```bash
npm run mobile:android
# or: npm run mobile:ios
```

React Native Firebase needs a native development build; Expo Go will not run the sign-in flow (and does not support SDK 58). After the build is installed, use `npm run mobile` for JavaScript changes. See [FIREBASE-SETUP.md](FIREBASE-SETUP.md) for the remaining Firebase setup.

For the CMS, copy `apps/cms/.env.example` to `apps/cms/.env.local`, fill in the Firebase **web app** configuration, then run:

```bash
npm run cms
```

See [CMS.md](CMS.md) for editor access, question import, Firestore rules, and Firebase Hosting deployment. `npm run cms:build` builds the hosting files into `apps/cms/dist`.

## Content

The CMS manages `triviaQuestions` in Firestore. The mobile game loads published questions when at least ten are available; until then, or when offline before a cache is available, it uses the 39 bundled questions in `apps/mobile/src/data/trivia.ts`. Editors can import those questions into the CMS as unpublished drafts, review their scripture references, and publish them.

Devotionals, updates, sermons and verses are edited in the CMS and read by the app from Firestore (see [CONTENT-GUIDE.md](CONTENT-GUIDE.md)). The trivia leaderboard (cycles, scoring, one-try sets) is described in [CMS.md](CMS.md#trivia-leaderboard); set `API.baseUrl` in `apps/mobile/src/config.ts` to the deployed CMS URL.
