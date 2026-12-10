# Bible translations, commentaries and cross references

## Translations

| Translation | Status | How it reaches the app |
|---|---|---|
| **KJV** — King James Version | ✅ Built in, offline | Public domain, bundled (`src/data/kjv/`) |
| **BSB**, **NHEB**, **ASV** | ✅ Downloaded per book, then offline | Public domain, hosted at `zion-tcog.web.app/bibles/<ID>/NN.json` |
| **NKJV** — New King James Version | 🔑 Needs licence | © Thomas Nelson → API.Bible (paid plan) |
| **AMPC** — Amplified Bible, Classic Edition | 🔑 Needs licence | © The Lockman Foundation → API.Bible if listed, else direct from Lockman |
| **TPT** — The Passion Translation | 🔑 Needs licence | © BroadStreet / Passion & Fire → API.Bible if listed, else direct |
| **NLT** — New Living Translation | 🔑 Needs key | © Tyndale → free key from **api.nlt.to** |
| **MSG** — The Message | 🔑 Needs licence | © NavPress → API.Bible (paid plan) |
| **ESV** — English Standard Version | 🔑 Needs key | © Crossway → free non-commercial key from **api.esv.org** |
| NIV, NASB | 🔑 Needs licence | API.Bible (paid plan) |

**Until a key is in place**, picking one of these shows the KJV text with a card saying the version is
coming to Zion. There is no link out to Bible.com. Nothing copyrighted is bundled or stored.

**When a key is in place**, the chapter is read live inside the app, with the publisher's copyright line
under it. Licensed text is kept in memory only (never saved to the phone), because ESV and others limit
how many verses an app may store (ESV: 500 verses or half a book).

### Turning a translation on (no app rebuild)
Dashboard → **Bible translations** (`admin/src/pages/Bible.jsx`). Keys are saved in `settings/app.bible`;
every phone reads them at start-up (`applySettings` in `src/lib/content.ts` → `BIBLE_LICENCES`).

**Option 1: YouVersion Platform (recommended: one free key, many versions).**
1. Sign in at platform.youversion.com with the church's YouVersion account and create an app "Zion TCOG"
   (free, non-profit, no ads).
2. Under Bible licences, accept each version wanted (NKJV, AMPC, TPT, NLT, MSG, ESV, NIV, NASB). Publishers
   decide; approval is not guaranteed for every version (TPT and AMPC may decline or take time).
3. Paste the App Key in the dashboard, press **Check which versions work** (shows Ready / Accept its licence /
   Not offered and fills in the Bible IDs), then **Save keys**.
API: `https://api.youversion.com/v1`, header `X-YVP-App-Key`; chapters via `/bibles/{id}/passages/{USFM}.{c}?format=html`,
split into verses by `data-usfm`, with a verse-by-verse fallback. **Untested against a real key yet** —
check a chapter of each version once the key arrives.

**Option 2: publishers' own keys (used first when set).** ESV: free non-commercial key at api.esv.org.
NLT: free key at api.nlt.to. API.Bible: free Starter plan = 3 copyrighted versions, 5,000 calls a month,
non-commercial, attribution link required; paste the key and each Bible ID.

Order the app tries: ESV/NLT own key → API.Bible (if that version has an ID) → YouVersion (`providerFor` in `src/lib/scripture.ts`).

`.env` keys still work as a fallback (`EXPO_PUBLIC_ESV_API_KEY`, `EXPO_PUBLIC_NLT_API_KEY`,
`EXPO_PUBLIC_API_BIBLE_KEY`, `EXPO_PUBLIC_YOUVERSION_KEY`, `EXPO_PUBLIC_API_BIBLE_<ID>`), but the dashboard is easier.

Notes:
- Register keys under the church, not a developer's private account.
- Keys inside an app can be read by a determined person. If that becomes a concern, move the calls into a
  Cloud Function (needs the Blaze plan) and keep the keys on the server.
- Code: `src/lib/scripture.ts` (`LICENSED`, `providerFor`, `licensedChapter`, `youVersionChapter`), `src/lib/bible.ts` (`getChapterIn`).

## Commentaries and cross references ("Understand this verse")

Select or highlight a verse → **Understand this verse** (or the prompt that appears after highlighting):

- **Commentary** — Jamieson-Fausset-Brown, Albert Barnes, Adam Clarke and Matthew Henry (all public domain).
  For notes written on a whole passage, paragraphs that mention the verse are shown first.
- **Cross-refs** — OpenBible.info cross references (CC BY 4.0; credit is shown in the app), best first.
- **My links** — members chain verses together, with an optional note. A link is saved on both verses (🔗 in
  the reader) and synced with their Bible marks (`users/{uid}/bible/state.links`).

Data comes from the Free Use Bible API (`bible.helloao.org`): no key, no limits, caching allowed. Each chapter
is fetched once and kept on the phone (`zion.comm.*`, `zion.xref.*`). Code: `src/lib/scripture.ts`,
`InsightSheet` in `app/bible.tsx`.
