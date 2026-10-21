# Zion

Zion is an npm-workspaces monorepo with two apps:

| Workspace | Purpose |
| --- | --- |
| `apps/mobile` | Expo iOS/Android church app |
| `apps/cms` | Web editor for Bible trivia questions |

Firebase Auth signs members and editors in. Firestore stores published trivia questions. Firebase Hosting is configured to serve the CMS. The mobile app keeps its existing local progress, Expo notifications, and optional Google Sheets leaderboard.

## Local development

Install dependencies once from the repository root:

```bash
npm install
```

For the mobile app, put `google-services.json` and (for iOS) `GoogleService-Info.plist` in `apps/mobile/`, then run:

```bash
npm run mobile:android
# or: npm run mobile:ios
```

React Native Firebase needs a native development build; Expo Go will not run the sign-in flow. After the build is installed, use `npm run mobile` for JavaScript changes. See [FIREBASE-SETUP.md](FIREBASE-SETUP.md) for the remaining Firebase setup.

For the CMS, copy `apps/cms/.env.example` to `apps/cms/.env.local`, fill in the Firebase **web app** configuration, then run:

```bash
npm run cms
```

See [CMS.md](CMS.md) for editor access, question import, Firestore rules, and Firebase Hosting deployment. `npm run cms:build` builds the hosting files into `apps/cms/dist`.

## Content

The CMS manages `triviaQuestions` in Firestore. The mobile game loads published questions when at least ten are available; until then, or when offline before a cache is available, it uses the 39 bundled questions in `apps/mobile/src/data/trivia.ts`. Editors can import those questions into the CMS as unpublished drafts, review their scripture references, and publish them.

Devotionals, updates, and sermons still use the existing optional Google Sheet feed described in [CONTENT-GUIDE.md](CONTENT-GUIDE.md). The leaderboard remains on-device unless its optional Apps Script endpoint is configured in [LEADERBOARD.md](LEADERBOARD.md).
