# Implement the Zion app upgrades

You are working on an Expo Router / React Native app called Zion TCOG. Implement the following changes in the target project. Make the changes yourself, preserve existing app behavior, and finish by running the validation commands. This document describes the completed work to reproduce; it is not a transcript of the conversation.

## Scope and order

1. Upgrade Expo and its compatible dependencies.
2. Set up Uniwind and Tailwind CSS v4 with a documented design language.
3. Add the named spacing scale and use it in the shared UI and Play tab.

Firebase with React Native Firebase was selected as a future backend, and notifications should remain on Expo. **Do not implement Firebase in this task.** Keep the existing Expo local notification behavior.

## 1. Expo upgrade

- Upgrade to Expo SDK 58 and the versions compatible with it. The completed project used `expo@^58.0.16`, `react-native@0.88.0`, `react@19.3.0`, `expo-router@~58.0.24`, `react-native-reanimated@4.7.1`, and `react-native-worklets@0.13.0`. Update other Expo modules, React Native packages, React DOM, React Native Web, and `@expo/metro-runtime` to SDK-compatible versions. Use `npx expo install --fix` and `npx expo-doctor` to resolve mismatches, rather than blindly upgrading every package to an incompatible major version.
- Use npm and commit/update `package-lock.json`. Remove an obsolete Bun lockfile if present.
- Migrate `src/lib/notify.js` to the current `expo-notifications` trigger format: daily triggers use `Notifications.SchedulableTriggerInputTypes.DAILY`; the test notification uses `TIME_INTERVAL`. Keep notification scheduling and permissions on Expo.
- Migrate image-picker options in `app/onboarding.jsx` and `app/profile.jsx` to the current `expo-image-picker` API.
- Update `app.json` to use the `expo-splash-screen` config plugin and keep the existing splash image and dark background. Preserve the app identifiers, existing permissions, and other plugins.
- Remove obsolete Babel configuration only if the upgraded Expo/Uniwind setup no longer needs it. Keep the app launchable on iOS, Android, and web.

## 2. Uniwind and design language

- Install `uniwind@^1.13.0`, `tailwindcss@^4.3.3`, `clsx`, and `tailwind-merge` (or mutually compatible versions for the target Expo SDK).
- Add `metro.config.js` using Expo's `getDefaultConfig` and `withUniwindConfig` from `uniwind/metro`, with `cssEntryFile: "./global.css"`. Create `global.css` with `@import "tailwindcss";` and `@import "uniwind";`. Import that CSS once from `app/_layout.jsx`. Let Uniwind generate its type declaration if applicable. Do not add an unnecessary Tailwind config or Uniwind Babel plugin.
- Define these brand colors as Tailwind theme tokens: `pine #0E1A14`, `pine-2 #16241C`, `card #1B2C22`, `card-raised #223429`, `forest #3C4D45`, `forest-soft #566B60`, `sand #E9CE9F`, `sand-deep #D8B87F`, `cream #F5EFE2`, `sage #A9B8AE`, `sage-dim #6E8076`, `danger #E08A7A`, and `success #8FC9A0`.
- Add semantic tokens: `background #0E1A14`, `surface #1B2C22`, `surface-raised #223429`, `primary #F5EFE2`, `secondary #A9B8AE`, `muted #6E8076`, `accent #E9CE9F`, `border #344239`, and `border-accent #665F46`. Define `rounded-card` as 20 px, `rounded-control` as 16 px, and `rounded-pill` as 100 px.
- Define font utilities for Fraunces display semibold and medium italic, plus Space Grotesk body regular, medium, and bold. Keep the font names aligned with the loaded Expo Google Fonts.
- Add a small `cn()` helper in `src/lib/cn.js` using `clsx` and `tailwind-merge`.
- Migrate `src/components/ui.js` shared components (`Screen`, `Card`, `Button`, `Eyebrow`, `H1`, `H2`, `Body`, `SectionHeader`, `Pill`) to Uniwind `className` styles. Preserve existing props and interactions, including `style` props for runtime values, card press behavior, button variants, and haptics. Migrate `app/(tabs)/play.jsx` as a complete example screen. Leave other screens working with their existing React Native `StyleSheet` values; keep `src/theme.js` in sync with CSS while they use it.
- Add `DESIGN-LANGUAGE.md` explaining the source of truth, color roles, typography, spacing, radii, shared component usage, and how to use `className` versus runtime `style`.

## 3. Named spacing scale

Define these tokens in `global.css` as `--spacing-<token>: <value>px`, and export the same numeric values as `spacingScale` from `src/theme.js`:

| Token | xxs | xs | sm | md | lg | xl | 2xl | 3xl | 4xl | 5xl | 6xl | 7xl | 8xl | 9xl | 10xl | 11xl | 12xl |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pixels | 2 | 4 | 6 | 8 | 10 | 12 | 14 | 16 | 20 | 24 | 32 | 36 | 40 | 48 | 64 | 72 | 80 |

The request supplied 17 values but only 15 names from `xxs` to `10xl`, so use `11xl` and `12xl` for 72 and 80 px. Update the shared UI and Play tab to use classes such as `p-4xl`, `gap-md`, and `mt-xxs`. Document the complete scale and examples in `DESIGN-LANGUAGE.md`.

## Acceptance checks

- `npx expo-doctor` passes without dependency or config warnings.
- `npx expo export --platform ios`, `npx expo export --platform android`, and `npx expo export --platform web` pass.
- Generated styles include named spacing utilities, such as `p-4xl` and `gap-md`.
- Existing navigation, notifications, onboarding/profile image selection, and Play interactions remain intact. Report any behavior that could not be checked on a device.
- Give a concise summary of changed files, validation results, and remaining limitations. Do not claim Firebase was implemented.
