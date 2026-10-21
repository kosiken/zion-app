const { withAppDelegate } = require("expo/config-plugins");

// @react-native-firebase/app looks for `factory.startReactNative(` to place
// `FirebaseApp.configure()`, but Expo 58's AppDelegate starts React Native from
// SceneDelegate, so the call is skipped and JS throws "No Firebase App '[DEFAULT]'".
// Configure Firebase right before AppDelegate hands off to super instead.
module.exports = function withFirebaseConfigure(config) {
  return withAppDelegate(config, (cfg) => {
    const { language, contents } = cfg.modResults;
    if (language !== "swift" || contents.includes("FirebaseApp.configure()")) return cfg;
    const anchor = /^(\s*)return super\.application\(application, didFinishLaunchingWithOptions: launchOptions\)/m;
    if (!anchor.test(contents)) {
      throw new Error("with-firebase-configure: AppDelegate.swift anchor not found; add FirebaseApp.configure() manually.");
    }
    cfg.modResults.contents = contents.replace(anchor, "$1FirebaseApp.configure()\n$&");
    return cfg;
  });
};
