# Posting devotionals & updates (no code needed)

The app's daily **Dear Christlike** devotionals, **weekly updates**, **sermons**, and
**scripture pop-ups** are edited in the **Zion CMS** (see [CMS.md](CMS.md)). Publish an item there
and it reaches everyone the next time they open the app — no developer needed.

How the app loads it:
- Signed-in users on iOS/Android read **published** items from Firestore and cache them for offline use.
- Offline, signed out, or on web, the app shows the last cached content, else the bundled starter
  content (`apps/mobile/src/data/seed.ts`), so it always works.
- If there are no published devotionals or verses, the starter ones are shown so Home never breaks.
  Updates and sermons show exactly what is published (even none).

## Writing guidance

**Devotionals** — title, verse, reference, body, prayer, confession, optional date.
- Leave `date` blank for an "evergreen" devotional the app rotates by day of the year.
  Set a date (YYYY-MM-DD) to show it on exactly that day.
- Separate paragraphs in the body with a blank line.
- Tip: to post today's devotional, publish one with today's date.

**Updates** — date, title, category (e.g. Event), body, optional image and link
(Instagram/YouTube/web). Newest date shows first.

**Sermons** — title, series, speaker, date, YouTube / Spotify / Apple links, thumbnail. Newest first.

**Verses** (the pop-ups through the day) — the verse text and its reference, e.g. Philippians 4:13.
