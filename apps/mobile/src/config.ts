// ─────────────────────────────────────────────────────────────────────────
//  ZION TCOG APP — CENTRAL CONFIG
//  Pastor Ayo: this is the ONE file where you paste links/keys. See SETUP.md.
// ─────────────────────────────────────────────────────────────────────────

// Church details. Mutable: admin settings (settings/app) are merged in at runtime.
export interface ChurchConfig {
  name: string;
  short: string;
  tagline: string;
  vision: string;
  mission: string;
  location: string;
  serviceTime: string;
  email: string;
  youtube: string;
  spotify: string;
  applePodcast: string;
  instagram: string;
  pastor: string;
  pastorRole: string;
  joinLink: string;
  website: string;
  privacyPolicy: string;
  prayerMeetLink: string;
  /** Roots weekly live class link. Blank = use the prayer Meet link. */
  rootsClassLink: string;
}

export interface GivingConfig {
  bank: string;
  accountName: string;
  accountNumber: string;
  note: string;
}

export interface ContentConfig {
  firebaseProjectId: string;
  firestoreEmulatorHost: string;
}

/** Notification settings: numeric defaults always present, text overrides come from the dashboard. */
export interface NotifyConfig {
  devotionalHour: number;
  devotionalMinute: number;
  dailyVerseCount: number;
  verseWindowStart: number;
  verseWindowEnd: number;
  devotionalTitle?: string;
  devotionalBody?: string;
  verseTitle?: string;
}

export interface LeaderboardConfig {
  prizeNote: string;
}

export interface FeatureFlags {
  community: boolean;
}

export const CHURCH: ChurchConfig = {
  name: "Zion, The City of God",
  short: "Zion",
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
  pastor: "Pastor Ayo Shobowale",
  pastorRole: "Lead Pastor",
  // "Find a church home" — the Join Zion form (same link as the website).
  joinLink: "https://tinyurl.com/JOIN-ZION",
  website: "https://www.ziontcog.com.ng",
  privacyPolicy: "https://zion-tcog.web.app/privacy.html",
  // Morning prayer / devotion — people join directly from the app.
  prayerMeetLink: "https://meet.google.com/jwb-wats-mom",
  // Roots weekly live class. Blank = use the prayer Meet link.
  rootsClassLink: "",
};

// Giving / partnership (shown with tap-to-copy, like the website)
export const GIVING: GivingConfig = {
  bank: "UBA",
  accountName: "ZION TCOG INTERNATIONAL",
  accountNumber: "1029682071",
  note: "Thank you for sowing into the move of God at Zion.",
};

// Licensed Bible translations (see BIBLE-TRANSLATIONS.md). Keys can be pasted
// in the Zion Admin dashboard (Bible translations) instead of here, so they
// take effect without a new app build. Until a key is in place the app shows KJV.
//  • ESV  — free non-commercial key from api.esv.org
//  • NLT  — free key from api.nlt.to (Tyndale)
//  • NKJV, AMPC, TPT, MSG, NIV, NASB — API.Bible paid plan; paste each
//    translation's Bible ID from the API.Bible dashboard.
export interface BibleLicences {
  youversionKey: string;
  youversionIds: Record<string, number | string>;
  esvKey: string;
  nltKey: string;
  apiBibleKey: string;
  apiBibleBase: string;
  apiBibleIds: Record<string, string>;
}

export const BIBLE_LICENCES: BibleLicences = {
  // One key for many versions: YouVersion Platform (platform.youversion.com).
  youversionKey: process.env.EXPO_PUBLIC_YOUVERSION_KEY || "",
  youversionIds: {},
  esvKey: process.env.EXPO_PUBLIC_ESV_API_KEY || "",
  nltKey: process.env.EXPO_PUBLIC_NLT_API_KEY || "",
  apiBibleKey: process.env.EXPO_PUBLIC_API_BIBLE_KEY || "",
  apiBibleBase: process.env.EXPO_PUBLIC_API_BIBLE_BASE || "https://rest.api.bible/v1",
  apiBibleIds: {
    NKJV: process.env.EXPO_PUBLIC_API_BIBLE_NKJV || "",
    AMPC: process.env.EXPO_PUBLIC_API_BIBLE_AMPC || "",
    TPT: process.env.EXPO_PUBLIC_API_BIBLE_TPT || "",
    MSG: process.env.EXPO_PUBLIC_API_BIBLE_MSG || "",
    NIV: process.env.EXPO_PUBLIC_API_BIBLE_NIV || "",
    NASB: process.env.EXPO_PUBLIC_API_BIBLE_NASB || "",
  },
};

// ── CONTENT SOURCE (Zion Admin dashboard → Firestore) ───────────────────────
// Devotionals, updates, sermons, events, scriptures and settings are posted
// from the Zion Admin dashboard (admin/ folder) and read here live.
// Until firebaseProjectId is set, the app uses the starter content in
// src/data/seed.js so everything still works.
export const CONTENT: ContentConfig = {
  firebaseProjectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  // Local testing only: e.g. "127.0.0.1:8080" to read from the Firestore emulator.
  firestoreEmulatorHost: process.env.EXPO_PUBLIC_FIRESTORE_EMULATOR_HOST || "",
};

// ── NOTIFICATIONS ──────────────────────────────────────────────────────────
export const NOTIFY: NotifyConfig = {
  devotionalHour: 6,     // 6am "Dear Christlike" prompt
  devotionalMinute: 0,
  // How many scripture/quote popups to sprinkle through the day (0–8)
  dailyVerseCount: 3,
  verseWindowStart: 9,   // earliest hour for a random verse popup
  verseWindowEnd: 21,    // latest hour
};

// ── LEADERBOARD ────────────────────────────────────────────────────────────
// The shared leaderboard now runs on Cloud Firestore (see FIREBASE-SETUP.md).
// Each signed-in account owns one row at leaderboard/{uid}. There is no URL to
// paste here anymore — the old Google Apps Script path has been retired and is
// kept only as an archived reference (leaderboard-apps-script.gs).
// `prizeNote` is still shown on the leaderboard header.
export const LEADERBOARD: LeaderboardConfig = {
  prizeNote: "Top 2 each month receive a prize from Zion 🏆",
};

// ── FEATURES ───────────────────────────────────────────────────────────────
// Switches for features that are built but not yet launched.
export const FEATURES: FeatureFlags = {
  // "Your Tribe" feed, reactions and community notifications. Needs the
  // Firebase Blaze plan + Cloud Functions deployed (see CLAUDE.md). Off for
  // the first store release.
  community: true,
};
