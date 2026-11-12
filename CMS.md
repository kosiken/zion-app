# Zion CMS setup

`apps/cms` (`@zion/cms`) is a Next.js 16 App Router app deployed on Vercel. It manages all app content in the **same Firebase project** as the mobile app:

| Section | Collection | Fields (match `apps/mobile/src/types.ts`) |
|---|---|---|
| Trivia questions | `triviaQuestions` | `setId` (required, a `triviaSets` id), `q`, `options[4]`, `answer` (0–3), `ref`, `difficulty` (easy/medium/hard) |
| Trivia sets | `triviaSets` | `title`, `order` (int, lower first), `retryable` (bool; missing = true) |
| Updates | `updates` | `date`, `title`, `category`, `body`, `image` |
| Devotionals | `devotionals` | `date` (`""` = evergreen, else `YYYY-MM-DD`), `title`, `verse`, `reference`, `body`, `prayer`, `confession` |
| Sermons | `sermons` | `title`, `series`, `speaker`, `date`, `youtube`, `spotify`, `apple`, `thumb` |
| Verses | `verses` | `text`, `reference` |

Every document also has `published` (bool), `createdAt` and `updatedAt` (server timestamps). There is no delete: unpublish instead. The one exception is trivia questions, which can be removed permanently (see below).

## How it works

- The browser uses the Firebase Web SDK **only** for **Sign in with Google** (popup, in-memory persistence). It posts the ID token to `/api/session`, which verifies it with `firebase-admin` (same-origin request, sign-in within the last 5 minutes, provider `google.com`, verified email) and checks the `role` custom claim (`owner` or `editor`). Only then does it set an httpOnly `__session` cookie (`createSessionCookie`, 5 days); the browser's Firebase session is signed out straight away. Sign-out revokes refresh tokens and clears the cookie.
- If the token has no role but `cmsInvites/{lowercased email}` exists, the route claims the invite in a transaction (deletes it, sets the role claim) and answers `refresh_token`; the login page refreshes the ID token once and posts again to get the cookie. No invite → `not_invited`.
- `src/proxy.ts` redirects requests without a cookie to `/login`. Every page and server action then re-verifies the cookie (including revocation) and the role claim.
- All reads and writes run on the server through the Admin SDK. Inputs are validated server-side with zod (`src/lib/content.ts`), mirroring the trivia Firestore rule (four distinct non-empty options, answer 0–3, reference, difficulty).

## Environment variables

Copy `apps/cms/.env.example` to `apps/cms/.env.local` for local dev, and set the same values in Vercel.

| Variable | Where it comes from | Exposure |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Console → Project settings → Your apps → Web app config | Public (sign-in only) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Project settings → Service accounts → Generate new private key (JSON) | **Server only** — never prefix with `NEXT_PUBLIC_` |

`FIREBASE_PRIVATE_KEY` may be pasted with literal `\n` sequences; the app converts them to newlines. In Vercel you can paste the key as-is.

## Firebase setup

1. Firebase Console → Authentication → Sign-in method → enable **Google** (set a support email). No Blaze plan, Identity Platform or MFA config is needed.
2. Create a Firebase Web app (for the public config) and a service-account key (for the Admin vars).
3. Authentication → Settings → **Authorized domains**: make sure `localhost` and your Vercel domain(s) (e.g. `zion-cms.vercel.app`, plus any custom domain) are listed, or the Google popup fails with `auth/unauthorized-domain`.

## Roles and access

Access is a custom claim on the Firebase user: `role: "owner" | "editor"`. Editors manage content; owners can also manage people on **Editors** (`/editors`, shown in the nav only to owners). Every role change revokes the user's refresh tokens, so their current session cookie is rejected (`verifySessionCookie(…, checkRevoked = true)`) and their next sign-in carries the new claim.

**Bootstrap the first owner:**

1. Open the CMS and click **Sign in with Google** with your account. You will be refused ("Ask an owner to invite…"), but this creates your Firebase user.
2. Run:

   ```bash
   npm run set-role --workspace @zion/cms -- you@gmail.com owner    # or editor, or none to remove
   ```

3. Sign in again.

The script reads the `FIREBASE_*` admin vars from `apps/cms/.env.local` (or the environment) and needs Node 22.6+. It only works on existing users.

**Migrate old editors** (one-time): `npm run set-role --workspace @zion/cms -- --migrate` gives `role: editor` to every UID in `triviaEditors` with `enabled == true` (users that already have a role are skipped). The `triviaEditors` collection is now **legacy**: nothing reads it, and its rule is unchanged. Note that old email/password accounts cannot sign in any more; those people must sign in with Google (a different Firebase user unless the email matches and account linking applies) and be invited.

**Inviting.** On Editors, an owner enters the person's **Google account email** and a role. If a Firebase user with that email already exists, the role is set straight away. Otherwise a pending invite is stored in `cmsInvites/{email}` (shown as *Pending*, with who invited them and when); the first time they sign in with that Google account they get the role. No email is sent; tell them the CMS URL yourself. Owners can **Cancel invite**.

Owners can change roles and **Remove** access. They cannot change their own role, and the last owner cannot be demoted or removed. Removing access revokes tokens, so the person is signed out on their next request.

**Account security.** Sign-in security is now whatever the Google account has. Ask every owner and editor to turn on **2-Step Verification** for their Google account. If the church uses Google Workspace, enforce 2-Step Verification for the organisation in the Workspace admin console.

## Firestore rules

`firestore.rules` keeps the existing trivia rules, but `editor()` is now `request.auth.token.role in ['owner', 'editor']` (the role claim, no `triviaEditors` lookup). Editors could still write trivia via the client SDK; the CMS no longer does. Trivia questions must carry a non-empty `setId`. `triviaSets` are readable by signed-in members when published (editors read all); client writes are denied. `updates`, `devotionals`, `sermons` and `verses` are readable by signed-in members when `published == true`, and all client writes are denied. `cmsInvites` is fully denied to clients (Admin SDK only). The Admin SDK bypasses rules. Everything else stays denied. Deploy with:

```bash
npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID
```

## Trivia sets

Trivia is managed set by set under one nav entry, **Trivia**:

- `/trivia` lists the sets (sorted by order) with a publish toggle, "X/Y questions published", **New set** and **Import starter bank**.
- `/trivia/new` creates a set (title, order, published); after saving you land on its page.
- `/trivia/[setId]` shows the set form and, below it, every question in the set (published and drafts) with its difficulty, a publish toggle, **Edit** and **Remove**. **Add question** opens `/trivia/[setId]/questions/new` with the set preset.
- `/trivia/[setId]/questions/[id]` edits a question. Its **Set** select lists all sets (drafts marked "(draft)"; the server rejects unknown set ids), so a question can be moved to another set. Saving returns to the question's set.
- **Remove** permanently deletes the question document (Admin SDK, editor role re-checked, after a confirm). This cannot be undone. Sets cannot be deleted: unpublish them instead.
- Old links redirect: `/trivia-sets` → `/trivia`, `/trivia-sets/<id>` → `/trivia/<id>`, and `/trivia/<questionId>` → the question inside its set.

The app reads published sets (`where("published","==",true)`, sorted by `order` on the client, so no composite index) and then a set's questions (`where("setId","==",id)` and `where("published","==",true)`). A question only shows when both it and its set are published.

## Import the starter trivia bank

Use **Import starter bank** on the Trivia (sets) page. It imports the 39 bundled questions (`src/data/trivia-seed.json`) as *unpublished drafts* with stable `starter-001` style IDs, and creates the unpublished sets `trivia-1`..`trivia-4` (Trivia1..Trivia4, order 1–4) if missing. Questions 001–010 go to trivia-1, 011–020 to trivia-2, 021–030 to trivia-3 and 031–039 to trivia-4. Existing IDs are never overwritten.

`npm run seed --workspace @zion/cms` does the same and also migrates older data: existing starter questions without a `setId` get one from the mapping above (only `setId` and `updatedAt` change). It is idempotent. Publish at least ten for the mobile game to use Firestore; until then it uses its bundled bank.

## Run and deploy

```bash
bun install --frozen-lockfile # at the repo root; applies the Firebase JWKS compatibility patch
npm run cms          # next dev
npm run cms:build    # next build
```

Vercel: import the repo, set **Root Directory** to `apps/cms` (framework: Next.js), add the env vars above, and deploy. Firebase Hosting is no longer used; `firebase.json` only references the Firestore rules.

`apps/cms/vercel.json` uses Bun to apply the committed `jwks-rsa@4.1.0` patch and runs `test:firebase-runtime` before building. The patch loads ESM-only `jose` with dynamic import, so Firebase Admin works when the serverless runtime disables synchronous ESM loading. Keep the repository's `patches/` directory available to the build (enable source files outside the root directory). Revisit the patch when upgrading `jwks-rsa` to a version with an upstream fix.

The mobile app reads published docs from these collections (signed-in, native), caching them and falling back to its bundled seed; see CONTENT-GUIDE.md.

## Trivia leaderboard

### Retryable sets

Each set has **Retryable** (checkbox on the set form, default on; the sets list shows a *Retryable* / *One try* badge). Sets without the field count as retryable; `npm run seed --workspace @zion/cms` backfills `retryable: true` on any set missing it. A one-try set rejects a member's second submission with `409 already_played`. On retryable sets, leaderboard points only count the improvement on the member's best score for that set within the cycle, so replaying can't farm points.

### Cycles

**Leaderboard** in the nav (`/leaderboard`) lists cycles (`leaderboardCycles/{cycleId}`: `title`, `startAt`, `endAt` Timestamps, `createdAt`, `updatedAt`) with status *Upcoming* / *Active* / *Ended*. A cycle is active when `startAt <= now < endAt`. Start/end are entered in **Lagos time (WAT, UTC+1)** and stored as Timestamps. Server rules (in a transaction): end after start; no overlap with any other cycle; once started, `startAt` is locked; a changed `endAt` can't be in the past (use **End now** on an active cycle, which sets `endAt = now`). Upcoming cycles with no entries can be deleted; started cycles can't. `/leaderboard/[cycleId]` shows the standings (rank, name, points, sets played) for prize decisions; ties share a rank.

### Collections (written only by the scoring API)

| Collection | Doc | Fields |
|---|---|---|
| `leaderboardCycles/{cycleId}/entries` | `{uid}` | `uid`, `name`, `photo` (string or null), `points`, `bests` (map setId → best score this cycle), `updatedAt` |
| `triviaAttempts` | auto id | `uid`, `setId`, `cycleId` (or null), `questionIds[]`, `answers[]` (choice index, -1 = timed out), `score`, `total`, `pointsAdded`, `createdAt` |
| `userSetResults` | `{uid}_{setId}` | `uid`, `setId`, `attempts`, `bestScore`, `bestTotal` (total of the attempt that set bestScore), `lastScore`, `lastTotal`, `lastAt` |

Rules: signed-in members can read cycles and entries; members can read only their own `userSetResults` and `triviaAttempts` (queries must filter `where uid == auth.uid`). All client writes are denied.

### Scoring API

`POST {CMS_URL}/api/trivia/attempts`, for example `https://zion-cms.vercel.app/api/trivia/attempts` (use your deployed CMS domain; locally `http://localhost:3000/api/trivia/attempts`). The mobile app needs this base URL as config (for example an `EXPO_PUBLIC_` variable). CORS allows any origin; auth is the token. `src/proxy.ts` excludes `/api/trivia` from the cookie redirect.

- Headers: `Authorization: Bearer <Firebase ID token>`, `Content-Type: application/json`.
- Body: `{ setId, answers: [{ questionId, choice }], name?, photo? }`. 1 to 50 answers, no duplicate questions, `choice` from -1 to 3. `name` is cleaned (control characters removed, max 60 characters); `photo` is kept only if it is an http(s) URL, otherwise null.
- The server checks the token (with a revocation check) and that the set exists and is published. Every question must be a published question in that set. `score` is the number of correct answers and `total` is `answers.length`. In one transaction it writes the attempt, upserts `userSetResults`, and, if a cycle is active, updates the member's entry: `pointsAdded = max(0, score − best for this set this cycle)`.
- Responses:
  - `200 { score, total, pointsAdded, cycle: {id, title} | null, correct: { [questionId]: answerIndex } }`
  - `401 unauthorized`
  - `400 invalid_body`
  - `404 set_not_found`
  - `409 { error: "already_played", bestScore }`

**Known limitation.** Questions, including `answer`, are readable by members so the app can show instant feedback. Server marking stops members faking their totals, but a determined member could still look up the answers in Firestore before submitting. Fixing this means hiding `answer` from clients and grading every answer on the server.

Deploy rules after this change: `npx firebase-tools deploy --only firestore:rules --project test-zion-4bf13`.
