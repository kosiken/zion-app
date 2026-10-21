// Legacy React Native style values. Match these to global.css while screens
// migrate to Uniwind; new static styles should use semantic Tailwind classes.
export const colors = {
  pine: "#0E1A14",       // deepest background
  pine2: "#16241C",      // raised surface
  card: "#1B2C22",       // card surface
  cardHi: "#223429",     // elevated card
  forest: "#3C4D45",     // core brand green
  forestSoft: "#566B60", // lifted green
  sand: "#E9CE9F",       // champagne accent
  sandDeep: "#D8B87F",   // deeper sand
  cream: "#F5EFE2",      // warm off-white text
  sage: "#A9B8AE",       // muted secondary text
  sageDim: "#6E8076",    // dim secondary
  line: "rgba(169,184,174,0.16)",
  lineHi: "rgba(233,206,159,0.28)",
  danger: "#E08A7A",
  gold: "#E9CE9F",
  success: "#8FC9A0",
};

export const fonts = {
  // Fraunces for display, Space Grotesk for body (loaded in _layout)
  display: "Fraunces_600SemiBold",
  displayItalic: "Fraunces_500Medium_Italic",
  body: "SpaceGrotesk_400Regular",
  bodyMed: "SpaceGrotesk_500Medium",
  bodyBold: "SpaceGrotesk_700Bold",
} as const;

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 100,
} as const;

export const spacingScale = {
  xxs: 2, xs: 4, sm: 6, md: 8, lg: 10, xl: 12,
  "2xl": 14, "3xl": 16, "4xl": 20, "5xl": 24,
  "6xl": 32, "7xl": 36, "8xl": 40, "9xl": 48,
  "10xl": 64, "11xl": 72, "12xl": 80,
} as const;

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
} as const;
