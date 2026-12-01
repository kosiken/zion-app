import { useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import PhotoHero, { PHOTOS } from "../src/components/PhotoHero";
import { Card, Button } from "../src/components/ui";
import { GIVING } from "../src/config";

const REASONS: { icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"]; t: string; d: string }[] = [
  { icon: "fire", t: "Fuel the outpouring", d: "Power every service, outreach and gathering where the Spirit moves." },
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
        <PhotoHero source={PHOTOS.give} tint={["rgba(216,184,127,0.4)", "rgba(14,26,20,0.3)", colors.scrim]} height={360} onBack={() => router.back()} eyebrow="Partner with Zion" title={"Sow into a\nmove of God."} titleSize={32} />

        <View style={{ padding: 20 }}>
          <Card style={styles.giveCard}>
            <Text style={styles.giveLabel}>Transfer your seed or partnership to</Text>

            <Pressable onPress={() => copy(GIVING.accountNumber, "num")} style={styles.detailRow}>
              <View>
                <Text style={styles.detailKey}>Account Number</Text>
                <Text style={styles.detailValBig}>{GIVING.accountNumber}</Text>
              </View>
              <View style={styles.copyBtn}>
                <MaterialCommunityIcons name={copied === "num" ? "check" : "content-copy"} size={16} color={colors.sand} />
                <Text style={styles.copyText}>{copied === "num" ? "Copied" : "Copy"}</Text>
              </View>
            </Pressable>

            <View style={styles.detailRowStatic}>
              <Text style={styles.detailKey}>Bank</Text>
              <Text style={styles.detailVal}>{GIVING.bank}</Text>
            </View>

            <Pressable onPress={() => copy(GIVING.accountName, "name")} style={styles.detailRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.detailKey}>Account Name</Text>
                <Text style={styles.detailVal}>{GIVING.accountName}</Text>
              </View>
              <View style={styles.copyBtn}>
                <MaterialCommunityIcons name={copied === "name" ? "check" : "content-copy"} size={16} color={colors.sand} />
                <Text style={styles.copyText}>{copied === "name" ? "Copied" : "Copy"}</Text>
              </View>
            </Pressable>
          </Card>

          <Text style={styles.note}>{GIVING.note}</Text>

          <View style={{ height: 10 }} />
          {REASONS.map((r) => (
            <View key={r.t} style={styles.reason}>
              <View style={styles.reasonIcon}>
                <MaterialCommunityIcons name={r.icon} size={20} color={colors.sand} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.reasonTitle}>{r.t}</Text>
                <Text style={styles.reasonBody}>{r.d}</Text>
              </View>
            </View>
          ))}

          <Card style={styles.verseCard}>
            <Text style={styles.verseText}>
              "Give, and it will be given to you — good measure, pressed down, shaken together,
              running over." — Luke 6:38
            </Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 12 },
  kicker: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.cream, marginTop: 8, lineHeight: 32 },
  giveCard: { backgroundColor: "rgba(60,77,69,0.25)", borderColor: "rgba(233,206,159,0.28)" },
  giveLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginBottom: 16 },
  detailRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(11,20,16,0.5)", borderRadius: radius.md, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  detailRowStatic: { backgroundColor: "rgba(11,20,16,0.3)", borderRadius: radius.md, padding: 16, marginBottom: 10 },
  detailKey: { fontFamily: fonts.bodyMed, fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase", color: colors.sage, marginBottom: 6 },
  detailValBig: { fontFamily: fonts.display, fontSize: 24, color: colors.cream, letterSpacing: 1 },
  detailVal: { fontFamily: fonts.bodyMed, fontSize: 16, color: colors.cream },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(233,206,159,0.1)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  copyText: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sand },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, textAlign: "center", marginTop: 16, marginBottom: 10 },
  reason: { flexDirection: "row", alignItems: "flex-start", marginBottom: 18 },
  reasonIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  reasonTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.cream },
  reasonBody: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginTop: 3, lineHeight: 19 },
  verseCard: { marginTop: 8, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
  verseText: { fontFamily: fonts.displayItalic, fontSize: 15, color: colors.cream, lineHeight: 23, textAlign: "center" },
}));
