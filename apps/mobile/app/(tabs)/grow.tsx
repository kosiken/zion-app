import { useEffect, useState, useCallback, type ComponentProps } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, accents, themed, onPhoto } from "../../src/theme";
import PhotoHero, { PHOTOS } from "../../src/components/PhotoHero";
import { Card, Eyebrow, Button } from "../../src/components/ui";
import { HABITS, markHabit, summary } from "../../src/lib/streaks";
import { syncMyScore } from "../../src/lib/leaderboard";
import type { Habit, StreakSummary } from "../../src/lib/streaks";
import { getRoots, courseProgress } from "../../src/lib/roots";
import type { CourseProgress } from "../../src/lib/roots";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export default function Grow() {
  const router = useRouter();
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [roots, setRoots] = useState<CourseProgress | null>(null);
  const refresh = useCallback(async () => { setStat(await summary()); setRoots(courseProgress(await getRoots(), "101")); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  // Devotional and Bible Study can't be ticked off with one tap: the
  // devotional completes inside the reader (after reading to the end) and
  // Bible Study completes when today's study notes are saved. Prayer is a
  // simple check-in.
  const log = async (habit: Habit) => {
    if (habit.id === "devotional") return router.push("/devotional");
    if (habit.id === "bible") return router.push("/study");
    const res = await markHabit(habit.id);
    await refresh();
    if (res.alreadyDone) {
      Haptics.selectionAsync();
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    syncMyScore();
    setToast(`+${res.pointsEarned} pts${res.didAll ? " · all 3 today! 🏆" : ""}`);
    setTimeout(() => setToast(null), 2200);
  };

  const done = stat?.todayDone || {};

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <PhotoHero source={PHOTOS.grow} tint={["rgba(79,163,154,0.35)", "rgba(7,17,12,0.3)", colors.scrim]} height={400} eyebrow="Daily Altar" title={"Build your altar,\nday by day."} titleSize={30}>
            <View style={styles.statRow}>
              <Stat label="Current streak" value={stat?.current ?? 0} icon="fire" />
              <Stat label="Best streak" value={stat?.best ?? 0} icon="trophy-variant" />
              <Stat label="Points" value={stat?.points ?? 0} icon="star-four-points" />
            </View>
        </PhotoHero>

        <View style={{ padding: 20 }}>
          {/* Roots Academy — discipleship courses */}
          <Pressable onPress={() => router.push("/roots")} style={styles.roots}>
            <LinearGradient colors={[accents.teal + "40", accents.teal + "0A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={[styles.habitIcon, { backgroundColor: accents.teal + "33" }]}>
              <MaterialCommunityIcons name="sprout" size={26} color={accents.teal} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.rootsKicker}>ROOTS ACADEMY</Text>
              <Text style={styles.habitLabel}>{roots?.graduated ? "You're rooted 🎓" : roots?.enrolled ? `Roots 101 · ${Math.round((roots.pct || 0) * 100)}% done` : "Start Roots 101"}</Text>
              <Text style={styles.habitSub}>{roots?.enrolled ? "Lessons, quizzes and the Thursday live class" : "4 weeks to get rooted in Christ and at home in Zion"}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={accents.teal} />
          </Pressable>

          <Eyebrow>Today's altar</Eyebrow>
          <Text style={styles.sub}>Read today's devotional to the end, log your Bible study, and check in after you pray. All three = bonus points.</Text>

          {HABITS.map((h) => {
            const isDone = !!done[h.id];
            const tone = ({ devotional: accents.ember, bible: accents.sky, prayer: accents.rose } as Record<string, string>)[h.id] || colors.sand;
            const per = stat?.perHabit?.[h.id];
            return (
              <Card key={h.id} style={[styles.habit, { borderLeftWidth: 3, borderLeftColor: tone }, isDone && { borderColor: tone + "66", backgroundColor: tone + "14" }]}>
                <View style={styles.habitRow}>
                  <View style={[styles.habitIcon, { backgroundColor: isDone ? tone : tone + "22" }]}>
                    <MaterialCommunityIcons name={h.icon as IconName} size={24} color={isDone ? colors.pine : tone} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.habitLabel}>{h.label}</Text>
                    <Text style={styles.habitSub}>
                      {per?.current ? `${per.current}-day streak · ` : ""}+{h.points} pts
                    </Text>
                    {!isDone && h.id !== "prayer" && (
                      <Text style={styles.habitHow}>{h.id === "devotional" ? "Read to the end to complete" : "Write what you studied & learnt"}</Text>
                    )}
                  </View>
                  <Pressable
                    onPress={() => log(h)}
                    style={[styles.check, { borderColor: tone + "88" }, isDone && { backgroundColor: tone, borderColor: tone }]}
                  >
                    <MaterialCommunityIcons
                      name={isDone ? "check-bold" : h.id === "prayer" ? "plus" : "chevron-right"}
                      size={20}
                      color={isDone ? colors.pine : tone}
                    />
                  </Pressable>
                </View>
              </Card>
            );
          })}

          <View style={{ height: 8 }} />
          <Button
            title="Open today's devotional"
            variant="gold"
            onPress={() => router.push("/devotional")}
            icon={<MaterialCommunityIcons name="book-open-variant" size={18} color={colors.pine} />}
          />
          <View style={{ height: 10 }} />
          <Button
            title="Open my journal"
            variant="ghost"
            onPress={() => router.push("/journal")}
            icon={<MaterialCommunityIcons name="notebook-outline" size={18} color={colors.cream} />}
          />
          <View style={{ height: 10 }} />
          <Button
            title="Set prayer & study reminders"
            variant="ghost"
            onPress={() => router.push("/reminders")}
            icon={<MaterialCommunityIcons name="bell-ring" size={18} color={colors.cream} />}
          />
          <View style={{ height: 10 }} />
          <Button
            title="See Top of the Tribe"
            variant="green"
            onPress={() => router.push("/leaderboard")}
            icon={<MaterialCommunityIcons name="crown" size={18} color="#F5EFE2" />}
          />

          <Card style={{ marginTop: 20, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" }}>
            <Text style={styles.verseNote}>
              "And let us consider how we may spur one another on toward love and good deeds." — Hebrews 10:24
            </Text>
          </Card>
        </View>
      </ScrollView>

      {toast ? (
        <View style={styles.toast}><Text style={styles.toastText}>{toast}</Text></View>
      ) : null}
    </View>
  );
}

function Stat({ label, value, icon }: { label: string; value: number | string; icon: IconName }) {
  return (
    <View style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={20} color={onPhoto.gold} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = themed(() => ({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.cream, marginTop: 8, lineHeight: 30 },
  statRow: { flexDirection: "row", gap: 10, marginTop: 18 },
  stat: { flex: 1, backgroundColor: "rgba(14,26,20,0.55)", borderRadius: radius.md, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  statValue: { fontFamily: fonts.display, fontSize: 24, color: onPhoto.text, marginTop: 6 },
  statLabel: { fontFamily: fonts.body, fontSize: 10, color: onPhoto.sub, marginTop: 2, textAlign: "center" },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginTop: 6, marginBottom: 16 },
  habit: { marginBottom: 12 },
  roots: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 22, borderWidth: 1, borderColor: accents.teal + "66", overflow: "hidden", marginBottom: 24 },
  rootsKicker: { fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 1.8, color: accents.teal, marginBottom: 2 },
  habitDone: { borderColor: "rgba(143,201,160,0.3)" },
  habitRow: { flexDirection: "row", alignItems: "center" },
  habitIcon: { width: 50, height: 50, borderRadius: 14, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  habitLabel: { fontFamily: fonts.display, fontSize: 18, color: colors.cream },
  habitHow: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sand, marginTop: 3 },
  habitSub: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, marginTop: 3 },
  check: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.lineHi, alignItems: "center", justifyContent: "center" },
  checkDone: { backgroundColor: colors.sand, borderColor: colors.sand },
  verseNote: { fontFamily: fonts.displayItalic, fontSize: 14, color: colors.cream, lineHeight: 21, textAlign: "center" },
  toast: { position: "absolute", bottom: 100, alignSelf: "center", backgroundColor: colors.cardHi, paddingVertical: 12, paddingHorizontal: 22, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  toastText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sand },
}));
