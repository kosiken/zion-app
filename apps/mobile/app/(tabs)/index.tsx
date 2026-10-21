import { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, RefreshControl, ScrollView, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, shadow } from "../../src/theme";
import { Card, Eyebrow, H2, Pill } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { loadContent, todaysDevotional, verseOfMoment } from "../../src/lib/content";
import { summary, lastSevenDays, HABITS } from "../../src/lib/streaks";
import { prettyDate, shortDate, todayKey } from "../../src/lib/dates";
import { getJSON, KEYS } from "../../src/lib/storage";
import type { Content, HistoryDay, IconName, Profile, StreakSummary } from "../../src/types";

function firstName(full: string | undefined): string {
  if (!full) return "";
  return full.trim().split(/\s+/)[0];
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [week, setWeek] = useState<HistoryDay[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const c = await loadContent();
    setContent(c);
    setStat(await summary());
    setWeek(await lastSevenDays());
    setProfile((await getJSON(KEYS.profile)) || {});
  }, []);

  useEffect(() => { load(); }, [load]);
  // Refresh profile (name/photo) when returning to Home after editing
  useFocusEffect(useCallback(() => {
    (async () => setProfile((await getJSON(KEYS.profile)) || {}))();
  }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const dev = content ? todaysDevotional(content.devotionals) : null;
  const verse = content ? verseOfMoment(content.verses) : null;
  const updates = content?.updates?.slice(0, 3) || [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.sand} />}
      >
        <LinearGradient colors={["#1A2C21", colors.pine]} style={styles.hero}>
          <SafeAreaView edges={["top"]}>
            <View style={styles.heroRow}>
              <View style={{ flex: 1 }}>
                <Text className="text-[14px] font-body text-secondary">
                  {greeting()}{profile?.name ? `, ${firstName(profile.name)}` : ""}
                </Text>
                <Text className="text-title font-display text-primary mt-xxs">Welcome to Zion</Text>
              </View>
              <Pressable onPress={() => router.push("/profile")} style={styles.avatar}>
                {profile?.photo ? (
                  <Image source={{ uri: profile.photo }} style={styles.avatarImg} />
                ) : (
                  <MaterialCommunityIcons name="account" size={24} color={colors.sand} />
                )}
              </Pressable>
            </View>

            {verse ? (
              <View style={styles.verseBox}>
                <Text className="text-verse font-display-italic text-primary">"{verse.text}"</Text>
                <Text className="text-caption font-body-medium text-accent mt-md tracking-[0.5px]">— {verse.reference}</Text>
              </View>
            ) : null}
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20, paddingTop: 10 }}>
          {/* Streak strip */}
          <Card onPress={() => router.push("/(tabs)/grow")} elevated style={{ marginBottom: 18 }}>
            <View style={styles.streakRow}>
              <View style={styles.flameWrap}>
                <MaterialCommunityIcons name="fire" size={30} color={colors.sand} />
                <Text className="absolute bottom-[4px] text-[11px] font-body-bold text-primary">{stat?.current ?? 0}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text className="text-title-sm font-display text-primary">
                  {stat?.current ? `${stat.current}-day streak` : "Start your streak today"}
                </Text>
                <Text className="text-body-sm font-body text-secondary mt-xxs">
                  {stat?.doneCount ?? 0}/{HABITS.length} done today · {stat?.points ?? 0} pts
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.sageDim} />
            </View>
            <View style={styles.weekRow}>
              {week.map((d) => (
                <View key={d.key} style={styles.weekCol}>
                  <View
                    style={[
                      styles.weekDot,
                      d.count > 0 && { backgroundColor: colors.forest, borderColor: colors.forest },
                      d.count === HABITS.length && { backgroundColor: colors.sand, borderColor: colors.sand },
                    ]}
                  >
                    {d.count === HABITS.length ? (
                      <MaterialCommunityIcons name="check" size={12} color={colors.pine} />
                    ) : null}
                  </View>
                  <Text className="text-micro font-body text-muted">{d.label}</Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Today's devotional */}
          <Eyebrow>Dear Christlike · {prettyDate(todayKey())}</Eyebrow>
          <Card onPress={() => router.push("/devotional")} style={{ marginTop: 10, marginBottom: 18 }}>
            {dev ? (
              <>
                <Pill>Today's Devotional</Pill>
                <H2 style={{ marginTop: 10 }}>{dev.title}</H2>
                <Text className="text-verse font-display-italic text-primary mt-lg">"{dev.verse}"</Text>
                <Text className="text-caption font-body-medium text-accent mt-sm">{dev.reference}</Text>
                <View style={styles.readRow}>
                  <Text className="text-[14px] font-body-medium text-accent">Read & be blessed</Text>
                  <MaterialCommunityIcons name="arrow-right" size={18} color={colors.sand} />
                </View>
              </>
            ) : (
              <Text className="text-verse font-display-italic text-primary mt-lg">Loading today's word…</Text>
            )}
          </Card>

          {/* Quick actions */}
          <View style={styles.actions}>
            <QuickAction icon="hands-pray" label="Prayer" onPress={() => router.push("/prayer")} />
            <QuickAction icon="play-circle" label="Sermons" onPress={() => router.push("/(tabs)/sermons")} />
            <QuickAction icon="hand-heart" label="Give" onPress={() => router.push("/give")} />
            <QuickAction icon="trophy" label="Leaders" onPress={() => router.push("/leaderboard")} />
          </View>

          {/* Updates */}
          <View style={styles.sectionHead}>
            <Eyebrow>From the house</Eyebrow>
            <Pressable onPress={() => router.push("/(tabs)/more")}>
              <Text className="text-body-sm font-body-medium text-accent">See all</Text>
            </Pressable>
          </View>
          {updates.map((u, i) => (
            <Card key={u.id ?? i} onPress={() => router.push({ pathname: "/update", params: u.id ? { id: u.id } : { i: String(i) } })} style={{ marginBottom: 12 }}>
              <View style={styles.updateRow}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
                    <Pill tone="sage">{u.category || "News"}</Pill>
                    <Text className="text-micro font-body text-muted self-center">{shortDate(u.date)}</Text>
                  </View>
                  <Text className="text-title-sm font-display text-primary mb-xs">{u.title}</Text>
                  <Text className="text-body-sm font-body text-secondary" numberOfLines={2}>{u.body}</Text>
                </View>
              </View>
            </Card>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

interface QuickActionProps {
  icon: IconName;
  label: string;
  onPress: () => void;
}

function QuickAction({ icon, label, onPress }: QuickActionProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.qa, pressed && { opacity: 0.8 }]}>
      <View style={styles.qaIcon}>
        <MaterialCommunityIcons name={icon} size={24} color={colors.sand} />
      </View>
      <Text className="text-caption font-body-medium text-secondary">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 6, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(233,206,159,0.12)",
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.lineHi, overflow: "hidden",
  },
  avatarImg: { width: 44, height: 44, borderRadius: 22 },
  verseBox: { marginTop: 20, padding: 16, borderRadius: radius.md, backgroundColor: "rgba(233,206,159,0.08)", borderWidth: 1, borderColor: "rgba(233,206,159,0.18)" },

  streakRow: { flexDirection: "row", alignItems: "center" },
  flameWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  weekRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  weekCol: { alignItems: "center", gap: 6 },
  weekDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.line, alignItems: "center", justifyContent: "center" },

  readRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },

  actions: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  qa: { alignItems: "center", flex: 1, gap: 8 },
  qaIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },

  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  updateRow: { flexDirection: "row", alignItems: "center" },
});
