// Zion TCOG — dynamic Expo config.
// This file replaces app.json so Firebase native config can be wired in only
// when the real credential files are present at the project root. It never
// fabricates credentials: if the files are absent (as in CI or a fresh clone),
// the RNFirebase plugins and googleServicesFile references are simply omitted,
// so `expo export` / web still work. See FIREBASE-SETUP.md.
const fs = require("fs");
const { version } = require("./package.json");
const path = require("path");

const IOS_GS = path.join(__dirname, "GoogleService-Info.plist");
const ANDROID_GS = path.join(__dirname, "google-services.json");

const hasIosFirebase = fs.existsSync(IOS_GS);
const hasAndroidFirebase = fs.existsSync(ANDROID_GS);
const hasAnyFirebase = hasIosFirebase || hasAndroidFirebase;

module.exports = () => {
  const plugins = [
    "expo-router",
    "expo-font",
    "expo-dev-client",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash.png",
        resizeMode: "contain",
        backgroundColor: "#3C4D45",
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/notification-icon.png",
        color: "#E9CE9F",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "Zion uses your photos so you can set a profile picture.",
      },
    ],
    [
      "expo-build-properties",
      {
        // react-native-firebase resolves Firebase via Swift Package Manager,
        // which requires dynamic (not static) framework linkage on iOS.
        ios: { useFrameworks: "dynamic" },
        // Firebase's Android SDK (firebase-auth 25) is compiled with Kotlin 2.4 (2.4.20 is the newest
        // Kotlin that Expo SDK 58's compiler plugins are published for);
        // the default Kotlin for RN 0.88 is 2.2, which can't read it.
        android: { kotlinVersion: "2.4.20" },
      },
    ],
  ];

  // Only register the React Native Firebase config plugins when at least one
  // real platform credential file exists. Firestore has no separate plugin.
  if (hasAnyFirebase) {
    plugins.push("@react-native-firebase/app");
    plugins.push("@react-native-firebase/auth");
  }

  const ios = {
    // iPhone-only for the first release (no iPad screenshots needed; it still
    // runs on iPad in iPhone mode).
    supportsTablet: false,
    bundleIdentifier: "org.ziontcog.app",
    infoPlist: {
      // Standard HTTPS only — no export-compliance paperwork needed.
      ITSAppUsesNonExemptEncryption: false,
    },
  };
  if (hasIosFirebase) ios.googleServicesFile = "./GoogleService-Info.plist";

  const android = {
    package: "org.ziontcog.app",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#3C4D45",
    },
    // No SCHEDULE_EXACT_ALARM: Google Play only allows it for clock/calendar
    // apps. Reminders still fire on time (Android may shift them by a minute).
    permissions: [
      "RECEIVE_BOOT_COMPLETED",
      "POST_NOTIFICATIONS",
    ],
  };
  if (hasAndroidFirebase) android.googleServicesFile = "./google-services.json";

  return {
    name: "Zion TCOG",
    slug: "zion-tcog",
    owner: "zion_tcog",
    version, // from package.json
    // Store build numbers are managed by EAS (eas.json → appVersionSource: remote).
    orientation: "portrait",
    icon: "./assets/icon.png",
    scheme: "ziontcog",
    userInterfaceStyle: "dark",
    newArchEnabled: true,
    assetBundlePatterns: ["**/*"],
    ios,
    android,
    web: {
      bundler: "metro",
      output: "single",
      favicon: "./assets/favicon.png",
    },
    plugins,
    experiments: {
      typedRoutes: false,
    },
    extra: {
      eas: {
        // Expo project "zion-tcog" owned by the zion_tcog Expo account.
        projectId: "215672e7-ccbe-427e-a434-141dc60178ed",
      },
      // Surfaced to the app so it can show a friendly "Firebase not configured"
      // state instead of crashing when credentials are missing in a given build.
      firebaseConfigured: hasAnyFirebase,
      firebasePlatforms: {
        ios: hasIosFirebase,
        android: hasAndroidFirebase,
      },
    },
  };
};
