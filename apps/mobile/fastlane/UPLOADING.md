# Store uploads (fastlane)

Uploads an archive you've already built. It does not build.

## iOS → TestFlight

```bash
export ASC_KEY_ID=L45949K3ZB            # from the AuthKey_<id>.p8 filename
export ASC_ISSUER_ID=<issuer-uuid>      # App Store Connect → Users and Access → Integrations
export ASC_KEY_PATH=../../AuthKey_L45949K3ZB.p8

cd apps/mobile
fastlane ios upload ipa:path/to/ZionTCOG.ipa
```

Then promote the build to App Store review in App Store Connect.

## Android → Google Play

```bash
export PLAY_JSON_KEY_PATH=/secure/path/play-service-account.json

cd apps/mobile
fastlane android upload aab:path/to/app.aab                 # internal track
fastlane android upload aab:path/to/app.aab track:production
fastlane android upload aab:path/to/app.aab status:draft    # required while the app has never been published
```

The service account needs release permissions for `org.ziontcog.app` (Play Console → Users and permissions).

## Building the archives

```bash
eas build --local --platform ios --profile production       # → .ipa
eas build --local --platform android --profile production   # → .aab
```

Keep the `.p8` and the Play JSON out of git (both are git-ignored).
