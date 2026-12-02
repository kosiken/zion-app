import React from "react";
import { View, Text, Pressable, Image } from "react-native";
import { ScrollView } from "./core";
import type { StyleProp, ViewStyle, TextStyle, ImageStyle } from "react-native";
import type { Edge } from "react-native-safe-area-context";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, shadow } from "../theme";
import { cn } from "../lib/cn";

// ── Screen ────────────────────────────────────────────────────────────────
export interface ScreenProps {
  children?: React.ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  className?: string;
  edges?: readonly Edge[];
}
export function Screen({ children, scroll = true, style, className, edges = ["top"] }: ScreenProps) {
  const Body = scroll ? ScrollView : View;
  return (
    <View className="flex-1" style={{ backgroundColor: colors.pine }}>
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        <Body
          className="flex-1"
          contentContainerClassName={scroll ? cn("p-4xl pb-9xl", className) : undefined}
          contentContainerStyle={scroll ? style : undefined}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </Body>
      </SafeAreaView>
    </View>
  );
}

// ── Card ──────────────────────────────────────────────────────────────────
export interface CardProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
  onPress?: () => void;
  elevated?: boolean;
}
export function Card({ children, style, className, onPress, elevated }: CardProps) {
  const content = (
    <View
      className={className}
      style={[
        { borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 18, backgroundColor: elevated ? colors.cardHi : colors.card },
        elevated && shadow.card,
        style,
      ]}
    >
      {children}
    </View>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync();
          onPress();
        }}
        style={({ pressed }) => (pressed ? { opacity: 0.85, transform: [{ scale: 0.99 }] } : null)}
      >
        {content}
      </Pressable>
    );
  }
  return content;
}

// ── Button ────────────────────────────────────────────────────────────────
export interface ButtonProps {
  title: React.ReactNode;
  onPress?: () => void;
  variant?: "gold" | "green" | "ghost";
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
  disabled?: boolean;
}
export function Button({ title, onPress, variant = "gold", icon, style, className, disabled }: ButtonProps) {
  const isGold = variant === "gold";
  const isGreen = variant === "green";
  const isGhost = variant === "ghost";
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress && onPress();
      }}
      className={cn("flex-row items-center justify-center gap-md py-2xl px-5xl rounded-pill", disabled && "opacity-50", className)}
      style={({ pressed }) => [
        isGold && { backgroundColor: colors.sand },
        isGreen && { backgroundColor: colors.forest },
        isGhost && { borderWidth: 1, borderColor: colors.lineHi },
        pressed ? { transform: [{ scale: 0.98 }] } : null,
        style,
      ]}
    >
      {icon}
      <Text className="font-body-medium text-[15px]" style={{ color: isGold ? colors.onAccent : isGreen ? "#F5EFE2" : colors.cream }}>
        {title}
      </Text>
    </Pressable>
  );
}

// ── Typography ──────────────────────────────────────────────────────────────
export interface TextBlockProps {
  children?: React.ReactNode;
  style?: StyleProp<TextStyle>;
  className?: string;
}
export type EyebrowProps = TextBlockProps;
export type H1Props = TextBlockProps;
export function Eyebrow({ children, style, className }: EyebrowProps) {
  return (
    <Text
      className={cn("font-body-medium text-[11px] tracking-[2.5px] uppercase", className)}
      style={[{ color: colors.sand }, style]}
    >
      {children}
    </Text>
  );
}

export function H1({ children, style, className }: H1Props) {
  return (
    <Text className={cn("font-display text-[30px] leading-[34px]", className)} style={[{ color: colors.cream }, style]}>
      {children}
    </Text>
  );
}

// The official Zion "city on a hill" mark (from the brand file).
export interface ZionMarkProps {
  size?: number;
  style?: StyleProp<ImageStyle>;
}
export function ZionMark({ size = 52, style }: ZionMarkProps) {
  return (
    <Image
      source={require("../../assets/brand/zion-mark-sand.png")}
      style={[{ width: size, height: size * (743 / 790), marginBottom: 18 }, style]}
      resizeMode="contain"
      accessibilityLabel="Zion, The City of God"
    />
  );
}

export interface H2Props extends TextBlockProps {
  numberOfLines?: number;
}
export function H2({ children, style, className, numberOfLines }: H2Props) {
  return (
    <Text numberOfLines={numberOfLines} className={cn("font-display text-[22px] leading-[26px]", className)} style={[{ color: colors.cream }, style]}>
      {children}
    </Text>
  );
}

export interface BodyProps extends TextBlockProps {
  dim?: boolean;
}
export function Body({ children, style, dim, className }: BodyProps) {
  return (
    <Text
      className={cn("font-body text-[15px] leading-[23px]", className)}
      style={[{ color: dim ? colors.sage : colors.cream }, style]}
    >
      {children}
    </Text>
  );
}

// ── Section header ──────────────────────────────────────────────────────────
export interface SectionHeaderProps {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  right?: React.ReactNode;
}
export function SectionHeader({ eyebrow, title, right }: SectionHeaderProps) {
  return (
    <View className="flex-row items-end justify-between mb-2xl mt-md">
      <View className="flex-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <H2 className={eyebrow ? "mt-xs" : undefined}>{title}</H2>
      </View>
      {right}
    </View>
  );
}

// ── Pill ────────────────────────────────────────────────────────────────────
export interface PillProps {
  children?: React.ReactNode;
  tone?: "sand" | "sage";
  className?: string;
}
export function Pill({ children, tone = "sand", className }: PillProps) {
  const isSand = tone === "sand";
  return (
    <View
      className={cn("self-start py-xs px-xl rounded-pill", className)}
      style={{ backgroundColor: isSand ? "rgba(201,154,69,0.16)" : "rgba(120,140,128,0.16)" }}
    >
      <Text className="font-body-medium text-[11px] tracking-[0.5px]" style={{ color: isSand ? colors.sand : colors.sage }}>
        {children}
      </Text>
    </View>
  );
}

// ── Gradient header ─────────────────────────────────────────────────────────
export interface GradientHeaderProps {
  children?: React.ReactNode;
  height?: number;
}
export function GradientHeader({ children, height = 220 }: GradientHeaderProps) {
  return (
    <LinearGradient
      colors={["#17271E", colors.pine]}
      style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, minHeight: height, justifyContent: "flex-end" }}
    >
      {children}
    </LinearGradient>
  );
}
