import React, { type ReactNode } from "react";
import { View, Text, Pressable, ScrollView, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { SafeAreaView, type Edges } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { cn } from "../lib/cn";
import { colors, shadow } from "../theme";

export interface ScreenProps {
  children?: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  edges?: Edges;
  className?: string;
}

export function Screen({ children, scroll = true, style, edges = ["top"], className }: ScreenProps) {
  return (
    <View className="flex-1 bg-background">
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {scroll ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName={cn("px-4xl pt-4xl pb-9xl", className)}
            contentContainerStyle={style}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View className={cn("flex-1", className)} style={style}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

export interface CardProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  elevated?: boolean;
  className?: string;
}

export function Card({ children, style, onPress, elevated = false, className }: CardProps) {
  const content = (
    <View
      className={cn(
        "rounded-card border border-border bg-surface p-4xl",
        elevated && "bg-surface-raised",
        className
      )}
      style={[elevated && shadow.card, style]}
    >
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => pressed ? { opacity: 0.85, transform: [{ scale: 0.99 }] } : undefined}
    >
      {content}
    </Pressable>
  );
}

const buttonVariants = {
  gold: "bg-accent",
  green: "bg-forest",
  ghost: "border border-sage/40 bg-transparent",
} as const;

export type ButtonVariant = keyof typeof buttonVariants;

export interface ButtonProps {
  title: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  className?: string;
}

export function Button({ title, onPress, variant = "gold", icon, style, disabled, className }: ButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      className={cn(
        "flex-row items-center justify-center gap-md rounded-pill px-5xl py-3xl",
        buttonVariants[variant] || buttonVariants.gold,
        disabled && "opacity-50",
        className
      )}
      style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }, style]}
    >
      {icon}
      <Text className={cn("font-body-medium text-[15px]", variant === "gold" ? "text-pine" : "text-cream")}>
        {title}
      </Text>
    </Pressable>
  );
}

export interface TextProps {
  children?: ReactNode;
  style?: StyleProp<TextStyle>;
  className?: string;
}

export function Eyebrow({ children, style, className }: TextProps) {
  return <Text className={cn("font-body-medium text-[11px] uppercase tracking-[2.5px] text-accent", className)} style={style}>{children}</Text>;
}

export function H1({ children, style, className }: TextProps) {
  return <Text className={cn("font-display text-[30px] leading-[34px] text-primary", className)} style={style}>{children}</Text>;
}

export function H2({ children, style, className }: TextProps) {
  return <Text className={cn("font-display text-[22px] leading-[26px] text-primary", className)} style={style}>{children}</Text>;
}

export function Body({ children, style, dim = false, className }: TextProps & { dim?: boolean }) {
  return <Text className={cn("font-body text-[15px] leading-[23px]", dim ? "text-secondary" : "text-primary", className)} style={style}>{children}</Text>;
}

export interface SectionHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  right?: ReactNode;
}

export function SectionHeader({ eyebrow, title, right }: SectionHeaderProps) {
  return (
    <View className="mt-md mb-2xl flex-row items-end justify-between">
      <View className="flex-1">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <H2 style={{ marginTop: eyebrow ? 4 : 0 }}>{title}</H2>
      </View>
      {right}
    </View>
  );
}

export function Pill({ children, tone = "sand" }: { children?: ReactNode; tone?: "sand" | "sage" }) {
  const sand = tone === "sand";
  return (
    <View className={cn("self-start rounded-pill px-xl py-xs", sand ? "bg-sand/15" : "bg-sage/15")}>
      <Text className={cn("font-body-medium text-[11px] tracking-[0.5px]", sand ? "text-sand" : "text-sage")}>
        {children}
      </Text>
    </View>
  );
}

export function GradientHeader({ children, height = 220 }: { children?: ReactNode; height?: number }) {
  return (
    <LinearGradient
      colors={["#17271E", colors.pine]}
      style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, minHeight: height, justifyContent: "flex-end" }}
    >
      {children}
    </LinearGradient>
  );
}
