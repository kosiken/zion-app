const fs = require("node:fs");
const path = require("node:path");

// Native Firebase config files. They're git-ignored, so EAS gets them via the repo-root
// .easignore. Fail loudly when one is missing instead of building without Firebase.
const iosFile = "./GoogleService-Info.plist";
const androidFile = "./google-services.json";
// Web deployment does not need the git-ignored native Firebase service files.
for (const file of process.env.ZION_WEB_BUILD === "1" ? [] : [iosFile, androidFile]) {
  if (!fs.existsSync(path.join(__dirname, file))) {
    throw new Error(`Missing apps/mobile/${file.slice(2)}: download it from the Firebase console (see FIREBASE-SETUP.md).`);
  }
}

module.exports = {
  name: "Zion TCOG",
  slug: "zion-tcog",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  scheme: "ziontcog",
  userInterfaceStyle: "dark",
  assetBundlePatterns: ["**/*"],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "org.ziontestcog.ios",
    infoPlist: {
      UIBackgroundModes: ["remote-notification"],
      ITSAppUsesNonExemptEncryption: false,
    },
    googleServicesFile: iosFile,
  },
  android: {
    package: "org.ziontcog.app",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0E1A14",
    },
    permissions: [
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.RECORD_AUDIO",
    ],
    googleServicesFile: androidFile,
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-font",
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#E9CE9F" }],
    ["expo-image-picker", { photosPermission: "Zion uses your photos so you can set a profile picture." }],
    "@react-native-community/datetimepicker",
    "expo-asset",
    ["expo-splash-screen", { image: "./assets/splash.png", resizeMode: "contain", backgroundColor: "#0E1A14" }],
    "expo-status-bar",
    "expo-web-browser",
    "@react-native-firebase/app",
    "@react-native-firebase/auth",
    "./plugins/with-firebase-configure",
    // React Native Firebase pulls Firebase in via SPM, which only links with dynamic frameworks.
    ["expo-build-properties", { ios: { useFrameworks: "dynamic" } }],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    eas: {
      projectId: "215672e7-ccbe-427e-a434-141dc60178ed",
    },
    router: {
      asyncRoutes: {
        web: true,
      },
    },
  },
  owner: "zion_tcog",
};
