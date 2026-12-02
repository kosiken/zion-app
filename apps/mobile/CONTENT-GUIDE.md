# Posting devotionals & updates (no code needed)

The app can read your daily **Dear Christlike** devotionals, **weekly updates**, **sermons**, and
**scripture pop-ups** straight from a Google Sheet. Once set up, you just type into the sheet and
the app updates for everyone — no developer needed.

Until you connect a sheet, the app shows the bundled starter content, so it always works.

---

## Step 1 — Make the Google Sheet

1. Sign in to Google as **ziontcog@gmail.com** and open https://sheets.new
2. Name it **"Zion App Content"**.
3. Create **4 tabs** (rename the bottom tabs): `Devotionals`, `Updates`, `Sermons`, `Verses`.

Put these **exact headers in row 1** of each tab:

**Devotionals**
| date | title | verse | reference | body | confession | prayer |
|---|---|---|---|---|---|---|
| 2026-10-20 | The God Who Sees You | You are the God who sees me. | Genesis 16:13 | First paragraph.⏎(Press Alt+Enter for new paragraphs) | Father, thank You… |

- `date` is optional. If you leave it blank, the app treats it as "evergreen" and rotates it.
  If you set a date (YYYY-MM-DD), it shows on exactly that day.

**Updates**
| date | title | category | body | image |
|---|---|---|---|---|
| 2026-10-18 | GenZeal is coming | Event | The Outpouring… | (leave blank for now) |

**Sermons**
| title | series | speaker | date | youtube | spotify | apple | thumb |
|---|---|---|---|---|---|---|---|---|
| The Anointing | GenZeal | Pastor Ayo | 2026-09-20 | https://youtu.be/… | https://open.spotify… | https://podcasts… | |

**Verses** (these are the pop-ups through the day)
| text | reference |
|---|---|
| I can do all things through Christ… | Philippians 4:13 |

---

## Step 2 — Publish each tab as CSV

For **each** of the 4 tabs:
1. **File ▸ Share ▸ Publish to web**.
2. In the dropdown, pick the **tab name** (e.g. "Devotionals") and the format **Comma-separated
   values (.csv)**.
3. Click **Publish** and copy the link it gives you.

You'll end up with 4 links.

## Step 3 — Paste the links into the app

Open **`src/config.js`** and fill in the `CONTENT` section:

```js
export const CONTENT = {
  devotionalsCsv: "PASTE_DEVOTIONALS_CSV_LINK",
  updatesCsv:     "PASTE_UPDATES_CSV_LINK",
  sermonsCsv:     "PASTE_SERMONS_CSV_LINK",
  versesCsv:      "PASTE_VERSES_CSV_LINK",
};
```

Save. That's it — the app now pulls live content, caches it offline, and refreshes when people
open it (pull down on the Home screen to refresh immediately).

> Tip: to post today's devotional, just add a new row to the Devotionals tab with today's date.
> Everyone who opens the app gets it.
