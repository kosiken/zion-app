// ─────────────────────────────────────────────────────────────────────────
//  ZION TCOG APP — CENTRAL CONFIG
//  Pastor Ayo: this is the ONE file where you paste links/keys. See SETUP.md.
// ─────────────────────────────────────────────────────────────────────────

export const CHURCH = {
  name: "Zion, The City of God",
  short: "Zion",
  pastor: "Pastor Ayo Shobowale",
  pastorRole: "Pastor",
  tagline: "The City of God",
  vision: "Till all men see and know Jesus.",
  mission: "Raising perfect men in Christ.",
  location: "Zion HQ, Opp. The Colossus, Opebi, Ikeja, Lagos.",
  serviceTime: "Sundays · 9:00 AM",
  email: "ziontcog@gmail.com",
  youtube: "https://www.youtube.com/@ZionTCOG",
  spotify: "https://open.spotify.com/show/6Ov6dNTGsauCgIBumdnMWH",
  applePodcast: "https://podcasts.apple.com/ng/podcast/zion-the-city-of-god/id6783227639",
  instagram: "https://www.instagram.com/ziontcog",
  genzealRegister: "https://bit.ly/genzeal2026",
  // Morning prayer / devotion — people join directly from the app.
  prayerMeetLink: "https://meet.google.com/jwb-wats-mom",
};

// Giving / partnership (shown with tap-to-copy, like the website)
export const GIVING = {
  bank: "UBA",
  accountName: "ZION TCOG INTERNATIONAL",
  accountNumber: "1029682071",
  note: "Thank you for sowing into the move of God at Zion.",
};

// ── CONTENT SOURCE (Google Sheet) ──────────────────────────────────────────
// Publish a Google Sheet to the web as CSV and paste the links here.
// Full steps in CONTENT-GUIDE.md. Until set, the app uses the bundled
// starter content in src/data/seed.js so everything still works.
export const CONTENT = {
  // Each should be a "Publish to web → CSV" link for that tab.
  devotionalsCsv: "",   // tab: Devotionals  (date,title,verse,reference,body,confession,prayer)
  updatesCsv: "",       // tab: Updates      (date,title,category,body,image)
  sermonsCsv: "",       // tab: Sermons      (title,series,speaker,date,youtube,spotify,apple,thumb)
  versesCsv: "",        // tab: Verses       (text,reference)  (for popups)
};

// ── NOTIFICATIONS ──────────────────────────────────────────────────────────
export const NOTIFY = {
  devotionalHour: 6,     // 6am "Dear Christlike" prompt
  devotionalMinute: 0,
  // How many scripture/quote popups to sprinkle through the day (0–8)
  dailyVerseCount: 3,
  verseWindowStart: 9,   // earliest hour for a random verse popup
  verseWindowEnd: 21,    // latest hour
};

// ── LEADERBOARD ────────────────────────────────────────────────────────────
// Local by default. To make it shared across everyone, follow LEADERBOARD.md
// (a tiny free Google Apps Script) and paste its URL here.
export const LEADERBOARD = {
  endpoint: "",          // Apps Script web-app URL; empty = on-device only
  prizeNote: "Top 2 each month receive a prize from Zion 🏆",
};
