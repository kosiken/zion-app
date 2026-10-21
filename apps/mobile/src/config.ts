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
// Trivia points per cycle live in Firestore; scores are checked by the CMS API.
export const LEADERBOARD = {
  prizeNote: "Top 2 each month receive a prize from Zion 🏆",
};

// ── API (Zion CMS) ─────────────────────────────────────────────────────────
// The deployed CMS URL, e.g. https://zion-cms.vercel.app (no trailing slash).
// For local dev set EXPO_PUBLIC_API_URL in apps/mobile/.env.local to your computer's
// LAN IP, e.g. http://192.168.1.20:3000. Empty = scores aren't submitted (practice only).
export const API = {
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? "",
};
