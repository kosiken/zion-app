import { View, Text, StyleSheet, Pressable, ScrollView, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import { colors, radius } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { CHURCH } from "../src/config";
import { markHabit } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";

async function openMeet() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  const url = CHURCH.prayerMeetLink;
  try { await WebBrowser.openBrowserAsync(url); }
  catch { Linking.openURL(url); }
}

export default function Prayer() {
  const router = useRouter();

  const joinAndLog = async () => {
    await openMeet();
    // Count joining morning prayer toward the prayer streak.
    await markHabit("prayer");
    syncMyScore();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1C2E23", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text className="text-eyebrow font-body-medium uppercase text-accent">Every morning · Live</Text>
            </View>
            <Text className="mt-lg text-title-lg font-display text-primary">Morning Devotion{"\n"}& Prayer</Text>
            <Text className="mt-lg font-body text-[14px] leading-[21px] text-secondary">
              Start your day with Jesus and the Zion family. Join the live prayer meeting straight
              from here.
            </Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          <Card elevated style={styles.joinCard}>
            <View style={styles.meetIcon}>
              <MaterialCommunityIcons name="video" size={34} color={colors.sand} />
            </View>
            <Text className="font-display text-[22px] text-primary">Join on Google Meet</Text>
            <Text className="mt-sm text-body-sm font-body text-secondary">meet.google.com/jwb-wats-mom</Text>
            <View style={{ height: 16 }} />
            <Button
              title="Join prayer now"
              onPress={joinAndLog}
              icon={<MaterialCommunityIcons name="video" size={18} color={colors.pine} />}
            />
            <Text className="mt-2xl text-center text-caption font-body text-muted">Joining counts toward your prayer streak 🔥</Text>
          </Card>

          <Card style={styles.verseCard}>
            <Text className="text-center text-verse font-display-italic text-primary">
              "Very early in the morning, while it was still dark, Jesus got up and went off to a
              solitary place, where he prayed." — Mark 1:35
            </Text>
          </Card>

          <Pressable onPress={() => router.push("/reminders")} style={styles.remindRow}>
            <MaterialCommunityIcons name="bell-ring" size={20} color={colors.sand} />
            <Text className="flex-1 text-label font-body-medium text-primary">Set my morning prayer reminder</Text>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.sageDim} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 26 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#E07A6A" },
  joinCard: { alignItems: "center", paddingVertical: 28 },
  meetIcon: { width: 70, height: 70, borderRadius: 20, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  verseCard: { marginTop: 16, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
  remindRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, padding: 16, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
});
