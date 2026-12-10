import type { ReactNode } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import type { TextInputProps } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, themed, headerTint } from "../theme";

// Header used by pushed screens: back button, eyebrow, title, optional action.
export interface ScreenHeaderProps {
  eyebrow?: string;
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  tint?: readonly [string, string, ...string[]];
}
export function ScreenHeader({ eyebrow, title, onBack, right, tint }: ScreenHeaderProps) {
  return (
    <LinearGradient colors={headerTint(tint || ["#122019", colors.pine])} style={styles.header}>
      <SafeAreaView edges={["top"]}>
        <View style={styles.headerRow}>
          <Pressable onPress={onBack} style={styles.back} hitSlop={10} accessibilityLabel="Back">
            <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
          </Pressable>
          {right}
        </View>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        {!!title && <Text style={styles.title}>{title}</Text>}
      </SafeAreaView>
    </LinearGradient>
  );
}

export interface InputProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
  minHeight?: number;
}
export function Input({ label, hint, error, multiline, style, minHeight, ...props }: InputProps) {
  return (
    <View style={{ marginBottom: 18 }}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.sageDim}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        style={[styles.input, multiline && { minHeight: minHeight || 120, paddingTop: 14 }, error && { borderColor: colors.danger }, style]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = themed(() => ({
  header: { paddingHorizontal: 22, paddingBottom: 22 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6, marginBottom: 14 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  eyebrow: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.cream, marginTop: 8, lineHeight: 33 },
  label: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sage, marginBottom: 8 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineHi, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 13, color: colors.cream, fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, marginTop: 6 },
  error: { fontFamily: fonts.body, fontSize: 12, color: colors.danger, marginTop: 6 },
}));
