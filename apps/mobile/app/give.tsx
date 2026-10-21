import { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { colors, radius } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { GIVING } from "../src/config";
import type { IconName } from "../src/types";

interface Reason {
  icon: IconName;
  t: string;
  d: string;
}

const REASONS: Reason[] = [
  { icon: "fire", t: "Fuel the outpouring", d: "Power GenZeal and every gathering where the Spirit moves." },
  { icon: "account-group", t: "Reach a generation", d: "Help carry this gospel to those who've not yet seen Jesus." },
  { icon: "home-heart", t: "Build the house", d: "Sow into a growing family being raised in Christ." },
];

export default function Give() {
  const router = useRouter();
  const [copied, setCopied] = useState("");

  const copy = async (text: string, key: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(key);
    setTimeout(() => setCopied(""), 1800);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1E2F24", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">Give · Partner</Text>
            <Text className="mt-md text-title-lg font-display text-primary">Sow into a{"\n"}move of God.</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          <Card style={styles.giveCard}>
            <Text className="mb-3xl text-body-sm font-body text-secondary">Transfer your seed or partnership to</Text>

            <Pressable onPress={() => copy(GIVING.accountNumber, "num")} style={styles.detailRow}>
              <View>
                <Text className="mb-sm font-body-medium text-[10px] uppercase tracking-[1.5px] text-secondary">Account Number</Text>
                <Text className="font-display text-[24px] tracking-[1px] text-primary">{GIVING.accountNumber}</Text>
              </View>
              <View style={styles.copyBtn}>
                <MaterialCommunityIcons name={copied === "num" ? "check" : "content-copy"} size={16} color={colors.sand} />
                <Text className="text-caption font-body-medium text-accent">{copied === "num" ? "Copied" : "Copy"}</Text>
              </View>
            </Pressable>

            <View style={styles.detailRowStatic}>
              <Text className="mb-sm font-body-medium text-[10px] uppercase tracking-[1.5px] text-secondary">Bank</Text>
              <Text className="font-body-medium text-[16px] text-primary">{GIVING.bank}</Text>
            </View>

            <Pressable onPress={() => copy(GIVING.accountName, "name")} style={styles.detailRow}>
              <View style={{ flex: 1 }}>
                <Text className="mb-sm font-body-medium text-[10px] uppercase tracking-[1.5px] text-secondary">Account Name</Text>
                <Text className="font-body-medium text-[16px] text-primary">{GIVING.accountName}</Text>
              </View>
              <View style={styles.copyBtn}>
                <MaterialCommunityIcons name={copied === "name" ? "check" : "content-copy"} size={16} color={colors.sand} />
                <Text className="text-caption font-body-medium text-accent">{copied === "name" ? "Copied" : "Copy"}</Text>
              </View>
            </Pressable>
          </Card>

          <Text className="mt-3xl mb-lg text-center text-body-sm font-body text-secondary">{GIVING.note}</Text>

          <View style={{ height: 10 }} />
          {REASONS.map((r) => (
            <View key={r.t} style={styles.reason}>
              <View style={styles.reasonIcon}>
                <MaterialCommunityIcons name={r.icon} size={20} color={colors.sand} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text className="text-title-sm font-display text-primary">{r.t}</Text>
                <Text className="mt-[3px] text-body-sm font-body text-secondary">{r.d}</Text>
              </View>
            </View>
          ))}

          <Card style={styles.verseCard}>
            <Text className="text-center text-verse font-display-italic text-primary">
              "Give, and it will be given to you — good measure, pressed down, shaken together,
              running over." — Luke 6:38
            </Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 12 },
  giveCard: { backgroundColor: "rgba(60,77,69,0.25)", borderColor: "rgba(233,206,159,0.28)" },
  detailRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(11,20,16,0.5)", borderRadius: radius.md, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  detailRowStatic: { backgroundColor: "rgba(11,20,16,0.3)", borderRadius: radius.md, padding: 16, marginBottom: 10 },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(233,206,159,0.1)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  reason: { flexDirection: "row", alignItems: "flex-start", marginBottom: 18 },
  reasonIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  verseCard: { marginTop: 8, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
});
