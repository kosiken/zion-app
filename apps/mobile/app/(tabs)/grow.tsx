import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, radius } from "../../src/theme";
import { Card, Eyebrow, Button } from "../../src/components/ui";
import { HABITS, markHabit, summary } from "../../src/lib/streaks";
import { syncMyScore } from "../../src/lib/leaderboard";
import type { Habit, IconName, StreakSummary } from "../../src/types";

export default function Grow() {
  const router = useRouter();
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => setStat(await summary()), []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const log = async (habit: Habit) => {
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
        <LinearGradient colors={["#1A2C21", colors.pine]} style={styles.hero}>
          <SafeAreaView edges={["top"]}>
            <Eyebrow>Grow in consistency</Eyebrow>
            <Text className="text-title font-display text-primary mt-md">Walk with God,{"\n"}one day at a time.</Text>

            <View style={styles.statRow}>
              <Stat label="Current streak" value={stat?.current ?? 0} icon="fire" />
              <Stat label="Best streak" value={stat?.best ?? 0} icon="trophy-variant" />
              <Stat label="Points" value={stat?.points ?? 0} icon="star-four-points" />
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          <Eyebrow>Today's disciplines</Eyebrow>
          <Text className="text-body-sm font-body text-secondary mt-sm mb-3xl">Tap each as you complete it. All three = bonus points.</Text>

          {HABITS.map((h) => {
            const isDone = !!done[h.id];
            const per = stat?.perHabit?.[h.id];
            return (
              <Card key={h.id} style={[styles.habit, isDone && styles.habitDone]}>
                <View style={styles.habitRow}>
                  <View style={[styles.habitIcon, isDone && { backgroundColor: colors.forest }]}>
                    <MaterialCommunityIcons name={h.icon} size={24} color={isDone ? colors.cream : colors.sand} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text className="text-title-sm font-display text-primary">{h.label}</Text>
                    <Text className="text-caption font-body text-secondary mt-[3px]">
                      {per?.current ? `${per.current}-day streak · ` : ""}+{h.points} pts
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => log(h)}
                    style={[styles.check, isDone && styles.checkDone]}
                  >
                    <MaterialCommunityIcons
                      name={isDone ? "check-bold" : "plus"}
                      size={20}
                      color={isDone ? colors.pine : colors.sand}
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
            title="Set prayer & study reminders"
            variant="ghost"
            onPress={() => router.push("/reminders")}
            icon={<MaterialCommunityIcons name="bell-ring" size={18} color={colors.cream} />}
          />
          <View style={{ height: 10 }} />
          <Button
            title="See the leaderboard"
            variant="green"
            onPress={() => router.push("/leaderboard")}
            icon={<MaterialCommunityIcons name="trophy" size={18} color={colors.cream} />}
          />

          <Card style={{ marginTop: 20, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" }}>
            <Text className="text-[14px] leading-[21px] font-display-italic text-primary text-center">
              "And let us consider how we may spur one another on toward love and good deeds." — Hebrews 10:24
            </Text>
          </Card>
        </View>
      </ScrollView>

      {toast ? (
        <View style={styles.toast}><Text className="text-[14px] font-body-bold text-accent">{toast}</Text></View>
      ) : null}
    </View>
  );
}

interface StatProps {
  label: string;
  value: number;
  icon: IconName;
}

function Stat({ label, value, icon }: StatProps) {
  return (
    <View style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.sand} />
      <Text className="text-[24px] font-display text-primary mt-sm">{value}</Text>
      <Text className="text-micro font-body text-secondary mt-xxs text-center">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  statRow: { flexDirection: "row", gap: 10, marginTop: 22 },
  stat: { flex: 1, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: radius.md, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  habit: { marginBottom: 12 },
  habitDone: { borderColor: "rgba(143,201,160,0.3)" },
  habitRow: { flexDirection: "row", alignItems: "center" },
  habitIcon: { width: 50, height: 50, borderRadius: 14, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  check: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.lineHi, alignItems: "center", justifyContent: "center" },
  checkDone: { backgroundColor: colors.sand, borderColor: colors.sand },
  toast: { position: "absolute", bottom: 100, alignSelf: "center", backgroundColor: colors.cardHi, paddingVertical: 12, paddingHorizontal: 22, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
});
