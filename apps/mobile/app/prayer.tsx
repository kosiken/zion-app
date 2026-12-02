import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed, onPhoto } from "../src/theme";
import PhotoHero, { PHOTOS } from "../src/components/PhotoHero";
import { Card, Button } from "../src/components/ui";
import { CHURCH } from "../src/config";
import { markHabit } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";

async function openMeet() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  const url = CHURCH.prayerMeetLink;
  if (!url) return;
  // Prefer the system handler so the Google Meet app opens when installed;
  // fall back to the in-app browser.
  try { await Linking.openURL(url); }
  catch { try { await WebBrowser.openBrowserAsync(url); } catch {} }
}

export default function Prayer() {
  const router = useRouter();

  const joinAndLog = async () => {
    await openMeet();
    // Count joining morning prayer toward the prayer streak.
    await markHabit("prayer", { live: true });
    syncMyScore();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <PhotoHero source={PHOTOS.prayer} tint={["rgba(217,139,122,0.4)", "rgba(14,26,20,0.3)", colors.scrim]} height={400} onBack={() => router.back()} title={"Morning Devotion\n& Prayer"} titleSize={32}>
          <View style={[styles.liveRow, { marginTop: 10 }]}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Every morning · Live</Text>
          </View>
          <Text style={styles.sub}>Start your day with Jesus and your tribe. Join the live prayer meeting straight from here.</Text>
        </PhotoHero>

        <View style={{ padding: 20 }}>
          <Card elevated style={styles.joinCard}>
            <View style={styles.meetIcon}>
              <MaterialCommunityIcons name="video" size={34} color={colors.sand} />
            </View>
            <Text style={styles.joinTitle}>Join on Google Meet</Text>
            <Text style={styles.joinSub}>{String(CHURCH.prayerMeetLink || "").replace(/^https?:\/\//, "")}</Text>
            <View style={{ height: 16 }} />
            <Button
              title="Join prayer now"
              onPress={joinAndLog}
              icon={<MaterialCommunityIcons name="video" size={18} color={colors.pine} />}
            />
            <Text style={styles.joinNote}>Joining counts toward your prayer streak 🔥</Text>
          </Card>

          <Card style={styles.verseCard}>
            <Text style={styles.verseText}>
              "Very early in the morning, while it was still dark, Jesus got up and went off to a
              solitary place, where he prayed." — Mark 1:35
            </Text>
          </Card>

          <Pressable onPress={() => router.push("/reminders")} style={styles.remindRow}>
            <MaterialCommunityIcons name="bell-ring" size={20} color={colors.sand} />
            <Text style={styles.remindText}>Set my morning prayer reminder</Text>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.sageDim} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  header: { paddingHorizontal: 20, paddingBottom: 26 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#E07A6A" },
  liveText: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: onPhoto.text },
  title: { fontFamily: fonts.display, fontSize: 32, color: onPhoto.text, marginTop: 10, lineHeight: 36 },
  sub: { fontFamily: fonts.body, fontSize: 14, color: onPhoto.sub, marginTop: 10, lineHeight: 21 },
  joinCard: { alignItems: "center", paddingVertical: 28 },
  meetIcon: { width: 70, height: 70, borderRadius: 20, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  joinTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.cream },
  joinSub: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginTop: 6 },
  joinNote: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, marginTop: 14, textAlign: "center" },
  verseCard: { marginTop: 16, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
  verseText: { fontFamily: fonts.displayItalic, fontSize: 15, color: colors.cream, lineHeight: 23, textAlign: "center" },
  remindRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, padding: 16, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  remindText: { flex: 1, fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
}));
