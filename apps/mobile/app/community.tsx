// Your Tribe — live feed of what members are doing, with a reaction that fits each moment
// (👋 wave at new members, 🔥 hype a streak, 🙌 celebrate all three, …).
import { useCallback, useState, type ComponentProps } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl, Image } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import { Card } from "../src/components/ui";
import PhotoHero, { PHOTOS } from "../src/components/PhotoHero";
import { getJSON, KEYS } from "../src/lib/storage";
import type { LocalProfile } from "../src/lib/profile";
import { ACTIVITY, ensureAvatarPublished, loadFeed, myAmens, setAmen, summariseToday, timeAgo, communityAvailable, reactionFor, PREVIEW_FEED } from "../src/lib/community";
import type { FeedRow } from "../src/lib/community";
import type { ActivityType } from "@zion/models";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const PREVIEW = PREVIEW_FEED;

export default function Community() {
  const router = useRouter();
  const [rows, setRows] = useState<FeedRow[] | null>(null);
  const [myPhoto, setMyPhoto] = useState("");
  useFocusEffect(useCallback(() => {
    getJSON<LocalProfile>(KEYS.profile).then((p) => { setMyPhoto(p?.photo || ""); ensureAvatarPublished(p).catch(() => {}); });
  }, []));
  const [amened, setAmened] = useState<Record<string, boolean>>({});
  const [preview, setPreview] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!communityAvailable()) {
      setPreview(__DEV__);
      setRows(PREVIEW);
      return;
    }
    try {
      const r = (await loadFeed()) || [];
      setRows(r);
      setAmened(await myAmens(r.map((x) => x.id)));
    } catch {
      setRows([]);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const toggleAmen = async (a: FeedRow) => {
    if (a.mine) return;
    const on = !amened[a.id];
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setAmened((m) => ({ ...m, [a.id]: on }));
    setRows((rs) => rs!.map((r) => (r.id === a.id ? { ...r, amens: Math.max(0, (r.amens || 0) + (on ? 1 : -1)) } : r)));
    if (!preview) {
      try { await setAmen(a.id, on); } catch { /* revert on failure */ setAmened((m) => ({ ...m, [a.id]: !on })); }
    }
  };

  const today = summariseToday(rows || []);
  const readers = today.devotional?.length || 0;
  const studiers = today.study?.length || 0;
  const prayers = today.prayer?.length || 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <FlatList
        data={rows || []}
        keyExtractor={(a) => a.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.sand} />}
        ListHeaderComponent={
          <>
            <PhotoHero source={PHOTOS.family} tint={["rgba(217,139,122,0.35)", "rgba(7,17,12,0.25)", colors.scrim]} height={380} onBack={() => router.back()} eyebrow="Your Tribe" title={"Iron sharpens\niron."} subtitle="See who is showing up for God today — and cheer them on." titleSize={34} />
            <View style={{ paddingHorizontal: 20 }}>
              {preview && <Text style={styles.previewNote}>Preview sample — real activity appears once you're signed in.</Text>}
              {!preview && (
                <View style={styles.todayRow}>
                  <Stat icon="book-open-variant" n={readers} label="read today" />
                  <Stat icon="book-cross" n={studiers} label="studied" />
                  <Stat icon="hands-pray" n={prayers} label="prayed" />
                </View>
              )}
              <Text style={styles.sub}>👋 Wave at new members · 🔥 Hype a streak · 🙌 Celebrate · 🙏 Pray with</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          rows === null ? undefined : (
            <Text style={styles.empty}>Be the first today — read the devotional or log your Bible study and the family will see it.</Text>
          )
        }
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item: a }) => {
          const kind = ACTIVITY[a.type as ActivityType] || ACTIVITY.devotional;
          const on = !!amened[a.id];
          const react = reactionFor(a.type);
          return (
            <Card style={styles.item}>
              {a.avatar || (a.mine && myPhoto) ? (
                <Image source={{ uri: a.avatar || myPhoto }} style={styles.avatar} />
              ) : (
                <View style={styles.avatar}><Text style={styles.initial}>{(a.name || "?")[0].toUpperCase()}</Text></View>
              )}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.line}>
                  <Text style={styles.name}>{a.mine ? "You" : a.name} </Text>
                  {kind.text(a)}
                </Text>
                <View style={styles.meta}>
                  <MaterialCommunityIcons name={kind.icon as IconName} size={13} color={colors.sageDim} />
                  <Text style={styles.time}>{timeAgo(a.at)}</Text>
                </View>
              </View>
              <Pressable onPress={() => toggleAmen(a)} disabled={a.mine} style={[styles.amen, on && styles.amenOn, a.mine && { opacity: 0.6 }]} accessibilityLabel={on ? `Undo ${react.label}` : react.label}>
                <Text style={styles.amenEmoji}>{react.emoji}</Text>
                <Text style={[styles.amenTxt, on && { color: colors.onAccent }]}>{a.mine ? a.amens || 0 : on ? react.done : react.label}{!a.mine && (a.amens || 0) > 0 ? ` · ${a.amens}` : ""}</Text>
              </Pressable>
            </Card>
          );
        }}
      />
    </View>
  );
}

function Stat({ icon, n, label }: { icon: IconName; n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.sand} />
      <Text style={styles.statN}>{n}</Text>
      <Text style={styles.statL}>{label}</Text>
    </View>
  );
}

const styles = themed(() => ({
  previewNote: { fontFamily: fonts.body, fontSize: 12, color: colors.sand, marginBottom: 12, textAlign: "center" },
  todayRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingVertical: 12, alignItems: "center" },
  statN: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginTop: 4 },
  statL: { fontFamily: fonts.body, fontSize: 11, color: colors.sage },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginBottom: 14 },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.sage, textAlign: "center", lineHeight: 21, padding: 24 },
  item: { flexDirection: "row", alignItems: "center", marginHorizontal: 20, marginBottom: 10, paddingVertical: 14 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#7D5A8C", alignItems: "center", justifyContent: "center" },
  initial: { fontFamily: fonts.display, fontSize: 18, color: "#F5EFE2" },
  line: { fontFamily: fonts.body, fontSize: 14, color: colors.cream, lineHeight: 20 },
  name: { fontFamily: fonts.bodyBold, color: colors.sand },
  meta: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 },
  time: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sageDim },
  amen: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 7, paddingHorizontal: 11, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi, marginLeft: 8 },
  amenOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  amenEmoji: { fontSize: 14 },
  amenTxt: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.cream },
}));
