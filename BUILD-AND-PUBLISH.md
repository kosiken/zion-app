# Building real apps for the App Store & Google Play

Zion uses React Native Firebase, so test it with a native development build (`npm run mobile:android` / `npm run mobile:ios` once, then `npm run mobile`); Expo Go does not support SDK 58 or React Native Firebase. Put `google-services.json` and `GoogleService-Info.plist` in `apps/mobile/` before building (`app.config.js` picks them up). To put **Zion TCOG** on the App Store and Play Store as a downloadable app, use **EAS Build** (Expo's cloud build service).

## What you'll need (one-time)
- A free **Expo account** → https://expo.dev (sign up).
- An **Apple Developer account** — $99/year (only if publishing to iPhone). apple.com/developer
- A **Google Play Developer account** — $25 one-time (for Android). play.google.com/console

These fees go to Apple and Google, not to us. Android is cheaper and faster to publish first.

## Step 1 — Install the builder
```bash
npm install -g eas-cli
eas login
```

## Step 2 — Link the project
```bash
cd zion-app/apps/mobile
eas init          # creates your project ID
```
The `projectId` lives in `extra.eas.projectId` in `apps/mobile/app.config.js`; EAS can't edit a JS config, so if `eas init` prints a new ID, paste it there.

## Step 3 — Build
```bash
# Android (gives you an .aab to upload to Play, or an .apk to test)
eas build --platform android --profile preview     # test APK
eas build --platform android --profile production  # Play Store .aab

# iOS (needs the Apple Developer account)
eas build --platform ios --profile production
```
EAS builds in the cloud and gives you a download link. No Mac required.

## Step 4 — Submit to the stores
```bash
eas submit --platform android   # uploads to Google Play
eas submit --platform ios       # uploads to App Store Connect
```
Then finish the listing (screenshots, description) in Play Console / App Store Connect.

## A ready-made eas.json
This project includes `eas.json` with sensible `preview` and `production` profiles, so the
commands above work out of the box.

## Icon & splash
Your Zion-branded icon and splash are already in `assets/` (generated from the city-skyline mark).
Swap them for higher-res brand art any time — keep the same filenames.

---

### Suggested order for launch
1. Test with an Expo development build until you're happy.
2. Connect the Google Sheet (CONTENT-GUIDE.md) and the trivia leaderboard (set `API.baseUrl` in `src/config.ts`; see the leaderboard section of CMS.md).
3. Build the **Android** app first (cheaper, faster review) and share it with the church.
4. Add **iOS** once the Apple account is ready.
