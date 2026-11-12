# Member web app on Vercel

The Expo member app has its own Vercel project, `zion-tcog-web`, separate from the
Next.js CMS project `zion-app`.

## Build configuration

- Root directory: `apps/mobile` (include source files outside the root directory).
- Framework: Other; Node: 24.x.
- Install: `bun install --frozen-lockfile`.
- Build: `npm run web:build`.
- Output: `dist` (Expo static web export).
- `vercel.json` enables clean routes and an index fallback for client navigation.

Configure these public build variables in Vercel:

```text
EXPO_PUBLIC_FIREBASE_API_KEY
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
EXPO_PUBLIC_FIREBASE_PROJECT_ID
EXPO_PUBLIC_FIREBASE_APP_ID
EXPO_PUBLIC_API_URL=https://zion-app-nine.vercel.app
```

Use the Firebase web-app configuration from `apps/mobile/.env.local`. Do not copy
the CMS Admin credentials or Android service-account key into this project.
Add the final web hostname to Firebase Authentication's authorized domains when
using authentication flows that require it.

## Local production export

From the repository root:

```sh
EXPO_PUBLIC_API_URL=https://zion-app-nine.vercel.app npm run web:build --workspace @zion/mobile
```

The script sets `ZION_WEB_BUILD=1`, which skips checking the git-ignored iOS and
Android Firebase files for a web-only export. Native builds still require them.
Screenshot fixtures are disabled unless explicitly requested for local development;
never set `ZION_SCREENSHOTS` in Vercel.

## Deployment

The app-specific `.vercel/project.json` is ignored by Git. Keep its link separate
from the CMS repository link. From the repository root, target the member project
explicitly:

```sh
VERCEL_PROJECT_ID=prj_VIisHP83fIwpcBXc9WQK3gJvlYaZ \
VERCEL_ORG_ID=team_m3MuLnLkKDNalvABsbYwCNnL \
npx vercel deploy --prod --yes
```

Web sign-in, content, trivia, and leaderboard use the Firebase JavaScript SDK.
Native scheduled notifications are not supported in the browser. Validate account
sign-in and trivia submission with a test account after deployment.
