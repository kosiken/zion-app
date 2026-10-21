const fs = require("node:fs");
const path = require("node:path");

// Expo merges app.json into `config` before calling this function.
module.exports = ({ config }) => {
  const iosFile = "./GoogleService-Info.plist";
  const androidFile = "./google-services.json";
  const hasIosFile = fs.existsSync(path.join(__dirname, iosFile));
  const hasAndroidFile = fs.existsSync(path.join(__dirname, androidFile));

  if (!hasIosFile && !hasAndroidFile) return config;

  return {
    ...config,
    ios: {
      ...config.ios,
      ...(hasIosFile ? { googleServicesFile: iosFile } : {}),
    },
    android: {
      ...config.android,
      ...(hasAndroidFile ? { googleServicesFile: androidFile } : {}),
    },
    plugins: [
      ...(config.plugins || []),
      "@react-native-firebase/app",
      "@react-native-firebase/auth",
      ["expo-build-properties", { ios: { useFrameworks: "dynamic" } }],
    ],
  };
};
