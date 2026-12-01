# Bible translations

| Translation | Status | Why |
|---|---|---|
| **KJV** — King James Version | ✅ Built in, works offline | Public domain |
| **BSB** — Berean Standard Bible | ✅ Downloaded per book, then offline | Public domain (since 2023) |
| **NHEB** — New Heart English Bible | ✅ Downloaded per book, then offline | Public domain |
| **ASV** — American Standard Version | ✅ Downloaded per book, then offline | Public domain |
| NKJV — New King James Version | 🔒 Needs licence | © Thomas Nelson (HarperCollins) |
| ESV — English Standard Version | 🔒 Needs licence | © Crossway |
| NIV — New International Version | 🔒 Needs licence | © Biblica (HarperCollins in the US) |
| NLT — New Living Translation | 🔒 Needs licence | © Tyndale House |
| NASB — New American Standard Bible | 🔒 Needs licence | © The Lockman Foundation |

BSB, NHEB and ASV are hosted with the dashboard at `https://zion-tcog.web.app/bibles/<ID>/NN.json`
(source files in `admin/public/bibles/`, CORS allowed in `firebase.json`). The app fetches a book the first
time it is opened and caches it (`zion.bible.<ID>.<book>`). Compare (any verse, all available translations)
and the "Share to your story" image card (`src/components/VerseStory.jsx`) work with all four.

The five copyrighted translations are listed in the app's translation picker as "Needs a publisher licence" and
switched off. To add them:

1. Create an account at **scripture.api.bible** (American Bible Society) and request access to each
   translation for the Zion app. Some publishers approve automatically; others ask for a short
   application. ESV can also be licensed directly via **api.esv.org**.
2. Once approved, send the API key and the translation IDs to your developer. The reader in
   `app/bible.jsx` and `src/lib/bible.js` is built so a second source can be plugged in: set
   `available: true` for the translation and add a fetcher for its chapters.
3. Licensed text usually can't be stored offline in full and must show the publisher's copyright line —
   the provider's terms will say exactly what's required.

KJV source: public-domain JSON (thiagobodruk/bible), 66 books · 1,189 chapters · 31,102 verses,
split into `src/data/kjv/01.json … 66.json`.
