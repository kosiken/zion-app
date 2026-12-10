# The shared leaderboard

The shared leaderboard now runs on **Cloud Firestore**, set up together with
accounts. There is nothing to paste into `src/config.js` anymore — once Firebase
is configured and a user signs in, their score is written to
`leaderboard/{uid}` and the app reads the live ranked list (top 100 by points).

**Set it up here → [FIREBASE-SETUP.md](./FIREBASE-SETUP.md).**

### Picking the monthly winners

Open **Firestore → `leaderboard`** in the Firebase Console. Each document is one
account (`name`, `points`, `streak`, `updatedAt`), and the app shows them
highest-points-first.

> ⚠️ **Scores are unverified.** Points are awarded on each person's device, so
> the client writes its own score. The security rules keep each user to their
> own row, but can't prove a score is genuine. Before awarding a real prize,
> confirm winners manually or move score writes to trusted server code. See the
> security section of FIREBASE-SETUP.md.

---

## Archived: the old Google Apps Script backend

Before Firebase, the leaderboard used a Google Sheet + Apps Script web app. That
path has been **retired**. The script is kept only as a reference at
[`leaderboard-apps-script.gs`](./leaderboard-apps-script.gs); the app no longer
reads or writes it, and `src/config.js` no longer has an `endpoint` field.

The Firestore model preserves the old sheet's visible behavior:

| Old sheet column | Firestore field | Source |
| --- | --- | --- |
| `id` | document id / `uid` | Firebase Auth UID |
| `name` | `name` | profile display name |
| `points` | `points` | `src/lib/streaks.js` total |
| `streak` | `streak` | `summary().current` |
| `updated` | `updatedAt` | Firestore server timestamp |

Rows are **not** migrated from the old sheet: names aren't stable identifiers.
If you must import historical data, prepare an explicit uid-to-row mapping first.
