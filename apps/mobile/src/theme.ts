// Zion TCOG — brand design system (shared with the website)
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

// Two palettes with the same token names, so every screen works in both.
//  • dark  — "Night shade": a deep, almost-black forest green (not black).
//  • light — "Zion gold": warm parchment-gold surfaces with deep green ink.
export type ThemeMode = "dark" | "light";
export interface Palette {
  pine: string; pine2: string; card: string; cardHi: string; forest: string; forestSoft: string;
  sand: string; sandDeep: string; cream: string; sage: string; sageDim: string; line: string; lineHi: string;
  danger: string; gold: string; success: string; onAccent: string; scrim: string;
}
export type ColorToken = keyof Palette;

export const PALETTES: Record<ThemeMode, Palette> = {
  dark: {
    pine: "#07110C",       // page background (night-shade green)
    pine2: "#0C1912",      // bars, raised areas
    card: "#112019",       // card surface
    cardHi: "#17291F",     // elevated card
    forest: "#3C4D45",     // core brand green
    forestSoft: "#566B60",
    sand: "#E9CE9F",       // champagne gold accent
    sandDeep: "#D8B87F",
    cream: "#F5EFE2",      // primary text
    sage: "#A3B3A8",       // secondary text
    sageDim: "#66786D",    // tertiary text
    line: "rgba(169,184,174,0.13)",
    lineHi: "rgba(233,206,159,0.26)",
    danger: "#E08A7A",
    gold: "#E9CE9F",
    success: "#8FC9A0",
    onAccent: "#07110C",   // text on gold buttons
    scrim: "#07110C",      // photo heroes fade into this
  },
  light: {
    pine: "#F4E9D2",       // page background (Zion gold parchment)
    pine2: "#EADBBB",
    card: "#FFF8EA",
    cardHi: "#FFFDF7",
    forest: "#3C4D45",
    forestSoft: "#7F9187",
    sand: "#9A6A1C",       // deep Zion gold (readable on light)
    sandDeep: "#7E5512",
    cream: "#1A2A21",      // primary text (deep green ink)
    sage: "#56655B",
    sageDim: "#86907F",
    line: "rgba(60,77,69,0.14)",
    lineHi: "rgba(154,106,28,0.35)",
    danger: "#B5493A",
    gold: "#C99A45",
    success: "#2F7D4E",
    onAccent: "#FFF8EA",
    scrim: "#0B1510",
  },
};

// Live token object. Screens import `colors`; switching theme updates it in
// place and remounts the app (see ThemeProvider in app/_layout.jsx).
export const colors: Palette = { ...PALETTES.dark };
export let themeMode: ThemeMode = "dark";
let themeVersion = 0;

export function applyTheme(mode: string): void {
  themeMode = mode === "light" ? "light" : "dark";
  Object.assign(colors, PALETTES[themeMode]);
  themeVersion += 1;
}

// Like StyleSheet.create, but re-evaluated after a theme change. Use:
//   const styles = themed(() => ({ box: { backgroundColor: colors.card } }));
export function themed<T extends NamedStyles<T>>(factory: () => T): T {
  let cache: T | null = null;
  let version = -1;
  const get = () => {
    if (version !== themeVersion) {
      cache = StyleSheet.create(factory());
      version = themeVersion;
    }
    return cache as T;
  };
  return new Proxy({} as T, {
    get: (_, key) => get()[key as keyof T],
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_, k) => ({ enumerable: true, configurable: true, value: get()[k as keyof T] }),
  });
}

// Text that sits on photos is always light, whatever the theme.
export const onPhoto = { text: "#F5EFE2", sub: "rgba(245,239,226,0.85)", gold: "#E9CE9F" };

export const fonts = {
  // Fraunces for display, Space Grotesk for body (loaded in _layout)
  display: "Fraunces_600SemiBold",
  displayItalic: "Fraunces_500Medium_Italic",
  body: "SpaceGrotesk_400Regular",
  bodyMed: "SpaceGrotesk_500Medium",
  bodyBold: "SpaceGrotesk_700Bold",
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 100,
};

export const spacing = (n: number): number => n * 4;

// Named spacing scale — kept in sync with --spacing-* tokens in global.css.
// Use the class form (p-4xl, gap-md…) in Uniwind screens; use these numeric
// values only where a runtime JS number is needed in StyleSheet-based screens.
export const spacingScale = {
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  "2xl": 14,
  "3xl": 16,
  "4xl": 20,
  "5xl": 24,
  "6xl": 32,
  "7xl": 36,
  "8xl": 40,
  "9xl": 48,
  "10xl": 64,
  "11xl": 72,
  "12xl": 80,
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
  },
  soft: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
};

// ── "Golden hour sanctuary" — warm accents beyond the brand greens ─────────
// Used sparingly: photo overlays, game cards, highlights, the notebook.
export type Accents = typeof accents;
export const accents = {
  ember: "#E8A05C",     // sunrise amber
  emberDeep: "#C9773A",
  rose: "#D98B7A",      // dusk rose
  plum: "#7D5A8C",      // evening
  sky: "#7FA7C9",       // calm blue
  midnight: "#18233A",  // night
  teal: "#4FA39A",
  violet: "#8E7CC3",
  parchment: "#F6EFE1", // notebook / sepia paper
  parchmentLine: "#E6D9BF",
  ink: "#2B2419",       // text on paper
  inkSoft: "#6B5E49",
};

// Time-of-day mood for photo heroes: the overlay tint, a glow and a label.
// Tints end in the photo scrim (always dark) so light text stays readable.
export type DayMoodKey = "morning" | "afternoon" | "evening" | "night";
export interface DayMood {
  key: DayMoodKey;
  label: string;
  icon: string;
  /** Three-stop gradient for LinearGradient. */
  tint: [string, string, string];
  glow: string;
}

export function dayMood(date: Date = new Date()): DayMood {
  const h = date.getHours();
  if (h >= 5 && h < 11)
    return { key: "morning", label: "Morning", icon: "weather-sunset-up", tint: ["rgba(201,119,58,0.5)", "rgba(7,17,12,0.15)", "#07110C"], glow: accents.ember };
  if (h >= 11 && h < 16)
    return { key: "afternoon", label: "Afternoon", icon: "white-balance-sunny", tint: ["rgba(216,184,127,0.32)", "rgba(7,17,12,0.2)", "#07110C"], glow: colors.sand };
  if (h >= 16 && h < 20)
    return { key: "evening", label: "Evening", icon: "weather-sunset-down", tint: ["rgba(125,90,140,0.5)", "rgba(217,139,122,0.16)", "#07110C"], glow: accents.rose };
  return { key: "night", label: "Night", icon: "weather-night", tint: ["rgba(24,35,58,0.7)", "rgba(24,35,58,0.35)", "#07110C"], glow: accents.sky };
}

// Gradient for plain screen headers: the given dark tint, or a gold wash in light mode.
export function headerTint(dark: readonly [string, string, ...string[]]): readonly [string, string, ...string[]] {
  return themeMode === "light" ? ["#E3C98F", "#EEDDB8", colors.pine] : dark;
}
