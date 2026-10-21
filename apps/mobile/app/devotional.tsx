import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius } from "../src/theme";
import { Button } from "../src/components/ui";
import { loadContent, todaysDevotional } from "../src/lib/content";
import { markHabit } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";
import { prettyDate, todayKey } from "../src/lib/dates";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import pastorAyo from "../src/assets/pastor-ayo.jpg";
import { CHURCH } from "../src/config";
import type { Devotional as DevotionalEntry, MarkHabitResult } from "../src/types";

type Celebration = Extract<MarkHabitResult, { alreadyDone: false }>;

export default function Devotional() {
  const router = useRouter();
  const [dev, setDev] = useState<DevotionalEntry | null>(null);
  const [done, setDone] = useState(false);
  const [celebrate, setCelebrate] = useState<Celebration | null>(null);

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      setDev(todaysDevotional(c.devotionals));
      const read = (await getJSON(KEYS.readDevotionals)) || {};
      setDone(!!read[todayKey()]);
    })();
  }, []);

  const complete = async () => {
    const read = (await getJSON(KEYS.readDevotionals)) || {};
    read[todayKey()] = true;
    await setJSON(KEYS.readDevotionals, read);
    const result = await markHabit("devotional");
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    syncMyScore();
    if (!result.alreadyDone) {
      setCelebrate(result);
      setTimeout(() => setCelebrate(null), 2600);
    }
  };

  if (!dev) {
    return (
      <View style={styles.loading}>
        <Text style={{ color: colors.sage, fontFamily: fonts.body }}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1C2E23", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">Dear Christlike · {prettyDate(todayKey())}</Text>
            <Text className="mt-md font-display text-[30px] leading-[34px] text-primary">{dev.title}</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 22 }}>
          <View style={styles.verseCard}>
            <MaterialCommunityIcons name="format-quote-open" size={26} color={colors.sand} />
            <Text className="mt-sm font-display-italic text-[20px] leading-[28px] text-primary">{dev.verse}</Text>
            <Text className="mt-lg text-body-sm font-body-medium text-accent">— {dev.reference}</Text>
          </View>

          <View style={styles.byline}>
            <Image source={pastorAyo} style={styles.bylineImg} />
            <View style={{ flex: 1 }}>
              <Text className="text-label font-body-medium text-primary">{CHURCH.pastor}</Text>
              <Text className="mt-xxs text-caption font-body text-accent">{CHURCH.pastorRole}, Zion</Text>
            </View>
          </View>

          {String(dev.body || "").split("\n").filter(Boolean).map((para, i) => (
            <Text key={i} className="mb-3xl text-reading font-body text-primary">{para}</Text>
          ))}

          {dev.confession ? (
            <View style={styles.confessionCard}>
              <View style={styles.confessionHead}>
                <MaterialCommunityIcons name="account-voice" size={18} color={colors.sand} />
                <Text className="text-eyebrow font-body-medium uppercase text-accent">Confession</Text>
              </View>
              <Text className="font-display-italic text-[18px] leading-[26px] text-primary">{dev.confession}</Text>
              <Text className="mt-lg text-caption font-body text-accent">Say it out loud over your life today.</Text>
            </View>
          ) : null}

          {dev.prayer ? (
            <View style={styles.prayerCard}>
              <Text className="mb-md text-eyebrow font-body-medium uppercase text-accent">Prayer</Text>
              <Text className="text-verse font-display-italic text-primary">{dev.prayer}</Text>
            </View>
          ) : null}

          <View style={{ marginTop: 26 }}>
            {done ? (
              <View style={styles.doneBox}>
                <MaterialCommunityIcons name="check-circle" size={22} color={colors.success} />
                <Text className="text-label font-body-medium text-success">Completed today — well done!</Text>
              </View>
            ) : (
              <Button title="Mark as read  ✦" onPress={complete} />
            )}
            <Text className="mt-4xl text-center font-display-italic text-[13px] leading-[20px] text-muted">
              "Blessed are those who hunger and thirst for righteousness, for they shall be filled." — Matthew 5:6
            </Text>
          </View>
        </View>
      </ScrollView>

      {celebrate ? (
        <View style={styles.celebrate} pointerEvents="none">
          <View style={styles.celebrateCard}>
            <MaterialCommunityIcons name="fire" size={40} color={colors.sand} />
            <Text className="mt-lg text-title font-display text-accent">+{celebrate.pointsEarned} points!</Text>
            <Text className="mt-xs font-body text-[14px] text-primary">
              {celebrate.current}-day streak{celebrate.didAll ? " · all 3 done today! 🏆" : ""}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.pine, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 22, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  verseCard: { backgroundColor: "rgba(233,206,159,0.08)", borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)", marginBottom: 20 },
  byline: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: colors.line },
  bylineImg: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: colors.lineHi },
  confessionCard: { marginTop: 8, padding: 20, borderRadius: radius.lg, backgroundColor: "rgba(233,206,159,0.1)", borderWidth: 1, borderColor: "rgba(233,206,159,0.3)", marginBottom: 14 },
  confessionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  prayerCard: { marginTop: 8, padding: 20, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  doneBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: radius.pill, backgroundColor: "rgba(143,201,160,0.12)", borderWidth: 1, borderColor: "rgba(143,201,160,0.3)" },
  celebrate: { position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" },
  celebrateCard: { backgroundColor: colors.cardHi, borderRadius: radius.xl, paddingVertical: 28, paddingHorizontal: 40, alignItems: "center", borderWidth: 1, borderColor: colors.lineHi },
});
