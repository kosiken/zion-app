// Full-bleed photo header with a tinted gradient that melts into the page.
// Used across the app so every section opens with a real Zion moment.
import { useEffect, useRef, useState } from "react";
import type { ReactNode, ComponentProps } from "react";
import { View, Text, Pressable, Image, StyleSheet, Animated } from "react-native";
import type { ImageSourcePropType, StyleProp, ViewStyle, ColorValue } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, fonts, themed, onPhoto } from "../theme";

/** Gradient colour stops for expo-linear-gradient (at least two). */
export type GradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

export const PHOTOS = {
  home: require("../../assets/photos/home-worship.jpg"),
  devotional: require("../../assets/photos/devotional-prayer.jpg"),
  prayer: require("../../assets/photos/prayer-hands.jpg"),
  sermons: require("../../assets/photos/sermons-preacher.jpg"),
  family: require("../../assets/photos/family-group.jpg"),
  more: require("../../assets/photos/more-stage.jpg"),
  welcome: require("../../assets/photos/welcome-vision.jpg"),
  grow: require("../../assets/photos/grow-worship.jpg"),
  devotionalPastor: require("../../assets/photos/devotional-pastor.jpg"),
  devotionalCommunity: require("../../assets/photos/devotional-community.jpg"),
  give: require("../../assets/photos/give-joy.jpg"),
};

// "City on a hill" vision artwork (scripts/vision-art.py), one per time of day.
export const HOME_VISION = require("../../assets/vision/home-vision.jpg");
// Home hero pictures: a different one each time the app opens, and they
// cross-fade slowly while Home is on screen.
export const HOME_VISIONS: ImageSourcePropType[] = [
  HOME_VISION,
  require("../../assets/vision/home-2.jpg"),
  require("../../assets/vision/home-3.jpg"),
  require("../../assets/vision/home-4.jpg"),
  require("../../assets/vision/home-5.jpg"),
  require("../../assets/vision/home-6.jpg"),
];

// Cycles through `sources`, cross-fading every `interval` ms. Starts at `start`.
export interface RotatingImageProps {
  sources: ImageSourcePropType[];
  start?: number;
  interval?: number;
}
export function RotatingImage({ sources, start = 0, interval = 12000 }: RotatingImageProps) {
  const [ix, setIx] = useState(start % sources.length);
  const [prev, setPrev] = useState<number | null>(null);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => setIx(start % sources.length), [start, sources.length]);
  useEffect(() => {
    if (sources.length < 2) return;
    const t = setInterval(() => {
      setIx((i) => { setPrev(i); return (i + 1) % sources.length; });
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 1400, useNativeDriver: true }).start(() => setPrev(null));
    }, interval);
    return () => clearInterval(t);
  }, [sources.length, interval, fade]);
  const fill = [StyleSheet.absoluteFill, { width: "100%", height: "100%" } as const];
  return (
    <>
      {prev !== null && <Image source={sources[prev]} style={fill} resizeMode="cover" />}
      <Animated.Image source={sources[ix]} style={[fill, { opacity: fade }]} resizeMode="cover" accessibilityIgnoresInvertColors />
    </>
  );
}
export const VISION = {
  morning: require("../../assets/vision/vision-dawn.jpg"),
  afternoon: require("../../assets/vision/vision-day.jpg"),
  evening: require("../../assets/vision/vision-dusk.jpg"),
  night: require("../../assets/vision/vision-night.jpg"),
};

/**
 * @param source   one of PHOTOS
 * @param sources  several pictures to cross-fade through instead (starts at `start`)
 * @param tint     gradient colours, top → bottom (last should be the page colour)
 * @param height   hero height
 * @param onBack   shows a frosted back button when given
 * @param right    element for the top-right
 * @param eyebrow/title/subtitle  text at the bottom of the hero
 * @param children extra content under the title (inside the hero)
 * @param position image focal point: "top" | "center"
 */
export interface PhotoHeroProps {
  source?: ImageSourcePropType;
  /** Rotate through these instead of showing `source`. */
  sources?: ImageSourcePropType[];
  start?: number;
  tint?: GradientColors;
  height?: number;
  onBack?: () => void;
  right?: ReactNode;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  titleSize?: number;
  /** Accepted but currently unused by the component. */
  position?: "top" | "center";
  top?: ReactNode;
}
export default function PhotoHero({
  source, sources, start = 0, tint, height = 300, onBack, right, eyebrow, title, subtitle, children, titleSize = 30, position = "center", top,
}: PhotoHeroProps) {
  const grad: GradientColors = tint || ["rgba(7,17,12,0.25)", "rgba(7,17,12,0.45)", colors.scrim];
  return (
    <View style={{ minHeight: height, justifyContent: "flex-end", overflow: "hidden" }}>
      {sources ? <RotatingImage sources={sources} start={start} /> : (
        <Image source={source} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} resizeMode="cover" accessibilityIgnoresInvertColors />
      )}
      <LinearGradient colors={grad} locations={grad.length === 3 ? [0, 0.55, 1] : undefined} style={StyleSheet.absoluteFill} />
      {/* readability scrim behind the text */}
      <LinearGradient colors={["transparent", "rgba(7,17,12,0.6)", colors.scrim]} locations={[0.3, 0.72, 1]} style={StyleSheet.absoluteFill} />
      {/* curved lip in the page colour, so the page reads as a sheet over the photo */}
      <View style={[styles.lip, { backgroundColor: colors.pine }]} />
      <SafeAreaView edges={["top"]} style={styles.top}>
        {onBack ? (
          <Pressable onPress={onBack} style={styles.glassBtn} hitSlop={10} accessibilityLabel="Back">
            <MaterialCommunityIcons name="chevron-left" size={26} color={onPhoto.text} />
          </Pressable>
        ) : <View />}
        {right || <View />}
      </SafeAreaView>
      {/* box-none: this overlay spans the full width from the top of the screen, over the
          back/right buttons, so let touches on its empty areas through to them. */}
      {top ? <SafeAreaView edges={["top"]} style={styles.topContent} pointerEvents="box-none">{top}</SafeAreaView> : null}
      <View style={styles.body}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        {!!title && <Text style={[styles.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.12) }]}>{title}</Text>}
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        {children}
      </View>
    </View>
  );
}

// A box filled edge-to-edge by a photo (cards, banners). Children sit on top.
export interface PhotoBoxProps {
  source: ImageSourcePropType;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  children?: ReactNode;
}
export function PhotoBox({ source, style, radius = 0, children }: PhotoBoxProps) {
  return (
    <View style={[{ overflow: "hidden", borderRadius: radius }, style]}>
      <Image source={source} style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} resizeMode="cover" accessibilityIgnoresInvertColors />
      {children}
    </View>
  );
}

export interface GlassButtonProps {
  icon?: ComponentProps<typeof MaterialCommunityIcons>["name"];
  onPress?: () => void;
  label?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}
export function GlassButton({ icon, onPress, label, children, style }: GlassButtonProps) {
  return (
    <Pressable onPress={onPress} style={[styles.glassBtn, style]} hitSlop={8} accessibilityLabel={label}>
      {children || <MaterialCommunityIcons name={icon} size={22} color={onPhoto.text} />}
    </Pressable>
  );
}

const styles = themed(() => ({
  top: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 18, paddingTop: 6 },
  glassBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(14,26,20,0.45)", borderWidth: 1, borderColor: "rgba(245,239,226,0.18)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  body: { paddingHorizontal: 22, paddingBottom: 46, paddingTop: 90 },
  topContent: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 22, paddingTop: 58 },
  lip: { position: "absolute", left: 0, right: 0, bottom: -1, height: 26, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  eyebrow: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2.4, textTransform: "uppercase", color: onPhoto.gold, marginBottom: 8 },
  title: { fontFamily: fonts.display, color: onPhoto.text, textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 12 },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: onPhoto.sub, marginTop: 8, lineHeight: 20 },
}));

// Full-screen backdrop: photo across the top half, fading into the page colour.
// Used for sign-in, sign-up and onboarding.
export interface BackdropProps {
  source: ImageSourcePropType;
  children?: ReactNode;
  tint?: string;
}
export function Backdrop({ source, children, tint = "rgba(7,17,12,0.35)" }: BackdropProps) {
  // Welcome screens are always in the night palette.
  const night = "#07110C";
  return (
    <View style={{ flex: 1, backgroundColor: night }}>
      <Image source={source} style={{ position: "absolute", top: 0, left: 0, right: 0, height: "62%", width: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
      <LinearGradient colors={[tint, "rgba(7,17,12,0.55)", night]} locations={[0, 0.35, 0.62]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}
