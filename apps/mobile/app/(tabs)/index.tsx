import { useEffect, useState, useCallback, type ComponentProps } from "react";
import type { ContentBundle } from "../../src/lib/content";
import type { StreakSummary, DayHistory } from "../../src/lib/streaks";
import type { FeedRow } from "../../src/lib/community";
import type { LocalProfile } from "../../src/lib/profile";
import type { DayMoodKey } from "../../src/theme";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
import { View, Text, StyleSheet, Pressable, RefreshControl, Image } from "react-native";
import { ScrollView } from "../../src/components/core";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, accents, dayMood, themed, onPhoto } from "../../src/theme";
const DEAR_CHRISTLIKE = require("../../assets/brand/dear-christlike-gold.png");
import PhotoHero, { PHOTOS, GlassButton, PhotoBox, HOME_VISIONS } from "../../src/components/PhotoHero";

import { CHURCH, FEATURES } from "../../src/config";
import { loadContent, todaysDevotional, verseOfMoment, readingMinutes } from "../../src/lib/content";
import { summary, lastSevenDays } from "../../src/lib/streaks";
import { prettyDate, shortDate, todayKey } from "../../src/lib/dates";
import { getJSON, setJSON, KEYS } from "../../src/lib/storage";
import { ACTIVITY, ensureAvatarPublished, loadFeed, timeAgo, communityAvailable, reactionFor, myAmens, setAmen, summariseToday, PREVIEW_FEED } from "../../src/lib/community";
import * as Haptics from "expo-haptics";

function firstName(full: string | null | undefined) {
  if (!full) return "";
  return full.trim().split(/\s+/)[0];
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// A new hero picture each time the app opens (not on every tab switch).
let heroPick: number | null = null;
async function nextHero(): Promise<number> {
  if (heroPick === null) {
    const last = await getJSON<number>("zion.heroIx");
    heroPick = typeof last === "number" && Number.isFinite(last)
      ? (last + 1) % HOME_VISIONS.length
      : Math.floor(Math.random() * HOME_VISIONS.length);
    setJSON("zion.heroIx", heroPick);
  }
  return heroPick;
}

export default function Home() {
  const [heroStart, setHeroStart] = useState(heroPick ?? 0);
  useEffect(() => { nextHero().then(setHeroStart); }, []);
  const router = useRouter();
  const [content, setContent] = useState<ContentBundle | null>(null);
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [week, setWeek] = useState<DayHistory[]>([]);
  const [profile, setProfile] = useState<LocalProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [devRead, setDevRead] = useState(false);
  const [family, setFamily] = useState<FeedRow[] | null>(null);
  const [tribePreview, setTribePreview] = useState(false);
  const [reacted, setReacted] = useState<Record<string, boolean>>({});

  const load = useCallback(async (force = false) => {
    const c = await loadContent({ force });
    setContent(c);
  }, []);

  // Streak, progress, profile and "read today" change on other screens, so
  // refresh them every time Home comes back into view.
  const refreshLocal = useCallback(async () => {
    setStat(await summary());
    setWeek(await lastSevenDays());
    const prof = (await getJSON<LocalProfile>(KEYS.profile)) || {};
    setProfile(prof);
    ensureAvatarPublished(prof).catch(() => {});
    const read = (await getJSON<Record<string, boolean>>(KEYS.readDevotionals)) || {};
    setDevRead(!!read[todayKey()]);
    if (communityAvailable()) {
      try {
        const rows = ((await loadFeed(40)) || []).map((r) => (r.mine && !r.avatar && prof.photo ? { ...r, avatar: prof.photo } : r));
        setFamily(rows);
        setReacted(await myAmens(rows.slice(0, 4).map((r) => r.id)));
      } catch { /* offline */ }
    } else if (__DEV__) {
      setTribePreview(true);
      setFamily(PREVIEW_FEED.map((r) => ({ ...r, day: todayKey() })));
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { refreshLocal(); }, [refreshLocal]));

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(true), refreshLocal()]);
    setRefreshing(false);
  };

  const dev = content ? todaysDevotional(content.devotionals) : null;
  const verse = content ? verseOfMoment(content.verses) : null;
  const updates = content?.updates?.slice(0, 3) || [];

  const mood = dayMood();
  // Tapping the verse opens it in the Bible ("Psalm 23:1 (KJV)" → Psalm 23:1).
  const openVerse = (ref: string | null | undefined) => router.push({ pathname: "/(tabs)/bible", params: { ref: String(ref || "").replace(/\s*\(.*\)\s*$/, "") } });
  const done: Record<string, boolean | undefined> = stat?.todayDone || {};
  const walk: { id: string; label: string; icon: IconName; color: string; go: () => void }[] = [
    { id: "devotional", label: "Devotional", icon: "book-open-variant", color: accents.ember, go: () => router.push("/devotional") },
    { id: "bible", label: "Bible study", icon: "book-cross", color: accents.sky, go: () => router.push("/study") },
    { id: "prayer", label: "Prayer", icon: "hands-pray", color: accents.rose, go: () => router.push("/prayer") },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.sand} />}
      >
        {/* Hero — real Zion worship, tinted by the time of day */}
        <PhotoHero
          sources={HOME_VISIONS}
          start={heroStart}
          tint={["rgba(7,17,12,0.35)", "rgba(7,17,12,0)", colors.scrim]}
          height={600}
          top={<View>
          <View style={styles.moodChip}>
            <MaterialCommunityIcons name={mood.icon as IconName} size={14} color={mood.glow} />
            <Text style={[styles.moodText, { color: mood.glow }]}>{greeting()} · {prettyDate(todayKey()).split(",")[0]}</Text>
          </View>
          <Text style={styles.heroTitle}>{headline(mood.key, firstName(profile?.name))}</Text>
          <Text style={styles.visionLine}>Till all men see and know Jesus.</Text>
          </View>}
          right={
            <GlassButton onPress={() => router.push("/profile")} label="My profile">
              {profile?.photo ? (
                <Image source={{ uri: profile.photo }} style={styles.avatarImg} />
              ) : (
                <MaterialCommunityIcons name="account" size={22} color={onPhoto.text} />
              )}
            </GlassButton>
          }
        >
          {verse ? (
            <Pressable onPress={() => openVerse(verse.reference)} style={({ pressed }) => [styles.verseGlass, pressed && { opacity: 0.85 }]} accessibilityLabel={`Open ${verse.reference} in the Bible`}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={[styles.verseLabel, { color: mood.glow }]}>Word for this hour</Text>
                <MaterialCommunityIcons name="book-open-page-variant" size={16} color={mood.glow} />
              </View>
              <Text style={styles.verseText}>“{verse.text}”</Text>
              <Text style={[styles.verseRef, { color: mood.glow }]}>{verse.reference}  ·  Read in the Bible →</Text>
            </Pressable>
          ) : null}
        </PhotoHero>

        <View style={{ paddingHorizontal: 20, paddingTop: 4 }}>
          {/* Today's walk */}
          <View style={styles.walkCard}>
            <Pressable onPress={() => router.push("/(tabs)/grow")} style={styles.walkHead}>
              <View style={styles.flame}>
                <MaterialCommunityIcons name="fire" size={22} color={accents.ember} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.walkTitle}>{stat?.current ? `${stat.current}-day streak` : "Start your streak today"}</Text>
                <Text style={styles.walkSub}>{stat?.doneCount ?? 0} of 3 today · {stat?.points ?? 0} points</Text>
              </View>
              <View style={styles.weekMini}>
                {week.map((d) => (
                  <View key={d.key} style={[styles.weekBar, { height: 6 + d.count * 6 }, d.count > 0 && { backgroundColor: d.count === 3 ? colors.sand : colors.forestSoft }]} />
                ))}
              </View>
            </Pressable>
            <View style={styles.walkRow}>
              {walk.map((w) => {
                const isDone = !!done[w.id];
                return (
                  <Pressable key={w.id} onPress={w.go} style={({ pressed }) => [styles.walkTile, isDone && { backgroundColor: w.color + "22", borderColor: w.color + "66" }, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <View style={[styles.walkIcon, { backgroundColor: isDone ? w.color : w.color + "22" }]}>
                      <MaterialCommunityIcons name={isDone ? "check-bold" : w.icon} size={18} color={isDone ? colors.pine : w.color} />
                    </View>
                    <Text style={styles.walkLabel}>{w.label}</Text>
                    <Text style={[styles.walkState, isDone && { color: w.color }]}>{isDone ? "Done" : "To do"}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Today's devotional — photo-led feature card */}
          <Pressable onPress={() => router.push("/devotional")} style={({ pressed }) => [styles.devCard, pressed && { opacity: 0.92 }]}>
            <PhotoBox source={PHOTOS.devotionalCommunity} style={styles.devImage}>
              <LinearGradient colors={["rgba(7,17,12,0.3)", "rgba(7,17,12,0)", "rgba(7,17,12,0.7)", "rgba(7,17,12,0.95)"]} locations={[0, 0.3, 0.7, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.devTop}>
                <View />
                <Text style={styles.devDate}>{prettyDate(todayKey())}</Text>
              </View>
              <Image source={DEAR_CHRISTLIKE} style={styles.devLogo} resizeMode="contain" accessibilityLabel="Dear Christlike" />
            </PhotoBox>
            <View style={styles.devBody}>
              {dev ? (
                <>
                  {/* Long titles/verses are clipped here; the full text is in the reader. */}
                  <Text style={styles.devTitle} numberOfLines={2}>{dev.title}</Text>
                  {!!dev.verse && <Text style={styles.devVerse} numberOfLines={3}>“{dev.verse}”</Text>}
                  <View style={styles.devFoot}>
                    {!!dev.reference && <Text style={styles.devRef} numberOfLines={1}>{dev.reference}</Text>}
                    <Text style={styles.devMeta}>{readingMinutes(dev)} min read</Text>
                  </View>
                  <View style={[styles.readBtn, devRead && styles.readBtnDone]}>
                    <Text style={[styles.readBtnText, devRead && { color: colors.sand }]}>{devRead ? "Read today ✓  ·  Read again" : "Read & be blessed"}</Text>
                    <MaterialCommunityIcons name="arrow-right" size={18} color={devRead ? colors.sand : colors.pine} />
                  </View>
                </>
              ) : (
                <Text style={styles.devVerse}>Loading today's word…</Text>
              )}
            </View>
          </Pressable>

          {/* Quick actions — each with its own colour */}
          <Text style={styles.section}>For your walk</Text>
          <View style={styles.actions}>
            <QuickAction icon="book-open-page-variant" label="Bible" color={accents.ember} onPress={() => router.push("/(tabs)/bible")} />
            <QuickAction icon="hands-pray" label="Prayer" color={accents.rose} onPress={() => router.push("/prayer")} />
            <QuickAction icon="microphone-variant" label="Sermons" color={accents.sky} onPress={() => router.push("/(tabs)/sermons")} />
            <QuickAction icon="hand-heart" label="Partner" color={colors.sand} onPress={() => router.push("/give")} />
            <QuickAction icon="notebook-outline" label="Journal" color={accents.teal} onPress={() => router.push("/journal")} />
            <QuickAction icon="pen" label="Notes" color={accents.violet} onPress={() => router.push("/sermon-note")} />
            <QuickAction icon="trophy" label="Leaders" color={accents.ember} onPress={() => router.push("/leaderboard")} />
            <QuickAction icon="sprout" label="Roots" color={accents.teal} onPress={() => router.push("/roots")} />
          </View>

          {/* Your Tribe — a live overview: who showed up today + the latest moments, react right here */}
          {FEATURES.community && (
            <TribeOverview
              rows={family}
              preview={tribePreview}
              reacted={reacted}
              onOpen={() => router.push("/community")}
              onReact={async (a: FeedRow) => {
                if (a.mine) return;
                const on = !reacted[a.id];
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                setReacted((m) => ({ ...m, [a.id]: on }));
                setFamily((rs) => rs!.map((r) => (r.id === a.id ? { ...r, amens: Math.max(0, (r.amens || 0) + (on ? 1 : -1)) } : r)));
                if (!tribePreview) { try { await setAmen(a.id, on); } catch { setReacted((m) => ({ ...m, [a.id]: !on })); } }
              }}
            />
          )}

          {/* Updates (hidden when the team hasn't posted any) */}
          {updates.length > 0 && (
            <View style={styles.sectionHead}>
              <Text style={styles.section}>Happening at Zion</Text>
              <Pressable onPress={() => router.push("/(tabs)/more")} hitSlop={8}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
          )}
          {updates.map((u, i) => (
            <Pressable key={i} onPress={() => router.push({ pathname: "/update", params: { i: String(i), ...(u.id ? { id: u.id } : {}) } })} style={({ pressed }) => [styles.updateCard, pressed && { opacity: 0.9 }]}>
              {/^https?:/.test(u.image || "") ? (
                <Image source={{ uri: u.image }} style={styles.updateThumb} />
              ) : (
                <View style={[styles.updateThumb, styles.updateThumbIcon]}>
                  <MaterialCommunityIcons name={categoryIcon(u.category)} size={24} color={colors.sand} />
                </View>
              )}
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.updateMeta}>{(u.category || "News").toUpperCase()} · {shortDate(u.date)}</Text>
                <Text style={styles.updateTitle} numberOfLines={2}>{u.title}</Text>
                <Text style={styles.updateBody} numberOfLines={2}>{u.body}</Text>
              </View>
            </Pressable>
          ))}
          <View style={{ height: 30 }} />
        </View>
      </ScrollView>
    </View>
  );
}

// Headline for the time of day. A different line every 3 hours, and the set
// shifts each day, so Home never says the same thing twice in a row.
const HEADLINES = {
  morning: [
    "Rise and shine{n}.", "New mercies this morning{n}.", "Good morning, {name}. He's been waiting.",
    "First things first{n}: Jesus.", "Today is the day the Lord has made{n}.", "Up and glowing{n}.",
    "Fresh oil for a fresh day{n}.", "Seek Him early{n}.",
  ],
  afternoon: [
    "Walk in the light{n}.", "Keep the fire burning{n}.", "Halfway there{n} — He's with you.",
    "Stay salty{n}. Stay lit.", "Grace for the rest of today{n}.", "Pause. Breathe. He's here{n}.",
    "Shine where you're planted{n}.", "You carry Zion everywhere{n}.",
  ],
  evening: [
    "Wind down with Him{n}.", "Count today's blessings{n}.", "Evening, {name}. Well done today.",
    "Lay it all at His feet{n}.", "He was faithful today{n}.", "Talk to Him before you sleep{n}.",
    "Let His peace settle in{n}.", "Golden hour with the Father{n}.",
  ],
  night: [
    "Rest in His peace{n}.", "He never sleeps{n} — so you can.", "Goodnight, {name}. You're held.",
    "Still waters, quiet heart{n}.", "Sleep safe under His wings{n}.", "Tomorrow's already covered{n}.",
    "Night watch with Jesus{n}.", "Be still and know{n}.",
  ],
};
function headline(key: DayMoodKey, name: string, now = new Date()) {
  const list = HEADLINES[key] || HEADLINES.afternoon;
  const day = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const line = list[(day * 3 + Math.floor(now.getHours() / 3)) % list.length];
  return line.replace("{n}", name ? `, ${name}` : "").replace("{name}", name || "friend");
}

const AVATAR_TONES = [accents.plum, accents.teal, accents.emberDeep, accents.sky, accents.rose, accents.violet];
function Avatar({ a, size = 40, ring }: { a: Pick<FeedRow, "name" | "avatar">; size?: number; ring?: boolean }) {
  const tone = AVATAR_TONES[[...String(a.name || "?")].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_TONES.length];
  const st = { width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: colors.card };
  return a.avatar ? <Image source={{ uri: a.avatar }} style={st} /> : (
    <View style={[st, { backgroundColor: tone, alignItems: "center", justifyContent: "center" }]}>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.42, color: "#F5EFE2" }}>{(a.name || "?")[0]}</Text>
    </View>
  );
}

function TribeOverview({ rows, preview, reacted, onOpen, onReact }: { rows: FeedRow[] | null; preview: boolean; reacted: Record<string, boolean>; onOpen: () => void; onReact: (a: FeedRow) => void }) {
  const list = rows || [];
  const today = summariseToday(list);
  const people = new Map<string, FeedRow>();
  list.filter((r) => r.day === todayKey()).forEach((r) => { if (!people.has(r.uid)) people.set(r.uid, r); });
  const faces = [...people.values()].slice(0, 5);
  const stats = [
    { n: today.devotional?.length || 0, label: "read", emoji: "📖" },
    { n: today.study?.length || 0, label: "studied", emoji: "💡" },
    { n: today.prayer?.length || 0, label: "prayed", emoji: "🙏" },
  ];
  return (
    <View style={styles.tribeCard}>
      <Pressable onPress={onOpen} style={styles.tribeHead}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={styles.tribeTitle}>Your Tribe</Text>
            <View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.liveText}>LIVE</Text></View>
          </View>
          <Text style={styles.tribeSub}>{preview ? "Preview sample — real activity once you're signed in" : "Iron sharpens iron — cheer each other on"}</Text>
        </View>
        <Text style={styles.seeAll}>See all →</Text>
      </Pressable>

      {/* Who showed up today */}
      <Pressable onPress={onOpen} style={styles.todayStrip}>
        <View style={{ flexDirection: "row" }}>
          {faces.length ? faces.map((a, i) => <View key={a.uid || a.id} style={{ marginLeft: i ? -12 : 0, zIndex: 10 - i }}><Avatar a={a} size={34} ring /></View>)
            : <View style={[styles.emptyFace]}><MaterialCommunityIcons name="account-group" size={18} color={colors.sand} /></View>}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.todayBig}>{people.size ? `${people.size} ${people.size === 1 ? "person" : "people"} showed up today` : "Be the first to show up today"}</Text>
          <View style={styles.statRow}>
            {stats.map((s) => <Text key={s.label} style={styles.statChip}>{s.emoji} {s.n} {s.label}</Text>)}
          </View>
        </View>
      </Pressable>

      {/* Latest moments, notification style */}
      {list.slice(0, 4).map((a) => {
        const r = reactionFor(a.type);
        const on = !!reacted[a.id];
        return (
          <View key={a.id} style={styles.tribeRow}>
            <Pressable onPress={onOpen}>
              <Avatar a={a} size={42} />
              <View style={styles.emojiBadge}><Text style={{ fontSize: 11 }}>{r.emoji}</Text></View>
            </Pressable>
            <Pressable onPress={onOpen} style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.tribeText} numberOfLines={2}>
                <Text style={styles.tribeName}>{a.mine ? "You" : a.name} </Text>
                {(ACTIVITY[a.type as keyof typeof ACTIVITY] || ACTIVITY.devotional).text(a)}
              </Text>
              <Text style={styles.tribeTime}>{timeAgo(a.at)}{a.amens ? `  ·  ${r.emoji} ${a.amens}` : ""}</Text>
            </Pressable>
            {!a.mine && (
              <Pressable onPress={() => onReact(a)} hitSlop={6} style={[styles.tribeReact, on && styles.tribeReactOn]} accessibilityLabel={`${r.label} ${a.name}`}>
                <Text style={{ fontSize: 13 }}>{r.emoji}</Text>
                <Text style={[styles.tribeCount, on && { color: colors.onAccent }]}>{on ? r.done : r.label}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      {!list.length && <Text style={[styles.tribeSub, { marginTop: 8 }]}>Read today's devotional and your tribe will see it.</Text>}
    </View>
  );
}

function categoryIcon(c: string | undefined): IconName {
  return ({ Announcement: "bullhorn-outline", Gist: "chat-processing-outline", Story: "book-heart-outline", Testimony: "star-four-points-outline", Teaching: "school-outline", Event: "calendar-star", Anniversary: "cake-variant-outline" } as Record<string, IconName>)[c ?? ""] || "newspaper-variant-outline";
}

function QuickAction({ icon, label, onPress, color }: { icon: IconName; label: string; onPress: () => void; color: string }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.qa, pressed && { transform: [{ scale: 0.95 }] }]}>
      <View style={[styles.qaIcon, { backgroundColor: color + "1F", borderColor: color + "40" }]}>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.qaLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = themed(() => ({
  avatarImg: { width: 42, height: 42, borderRadius: 21 },
  moodChip: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "rgba(14,26,20,0.45)", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 100, borderWidth: 1, borderColor: "rgba(245,239,226,0.14)" },
  moodText: { fontFamily: fonts.bodyMed, fontSize: 12.5, letterSpacing: 0.3 },
  heroTitle: { fontFamily: fonts.display, fontSize: 38, lineHeight: 42, color: onPhoto.text, marginTop: 12, textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 14 },
  verseGlass: { marginTop: 18, padding: 16, borderRadius: 20, backgroundColor: "rgba(14,26,20,0.55)", borderWidth: 1, borderColor: "rgba(245,239,226,0.14)" },
  verseText: { fontFamily: fonts.displayItalic, color: onPhoto.text, fontSize: 17, lineHeight: 25, marginTop: 8 },
  verseLabel: { fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase" },
  visionLine: { fontFamily: fonts.displayItalic, fontSize: 15, color: onPhoto.gold, marginTop: 8 },
  verseRef: { fontFamily: fonts.bodyMed, fontSize: 12, marginTop: 8, letterSpacing: 0.6 },

  walkCard: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 18 },
  walkHead: { flexDirection: "row", alignItems: "center" },
  flame: { width: 44, height: 44, borderRadius: 14, backgroundColor: "rgba(232,160,92,0.14)", alignItems: "center", justifyContent: "center" },
  walkTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.cream },
  walkSub: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, marginTop: 2 },
  weekMini: { flexDirection: "row", alignItems: "flex-end", gap: 4, height: 26 },
  weekBar: { width: 6, borderRadius: 3, backgroundColor: colors.line },
  walkRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  walkTile: { flex: 1, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: "rgba(255,255,255,0.03)", padding: 12 },
  walkIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  walkLabel: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.cream },
  walkState: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sageDim, marginTop: 2 },

  devCard: { borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, marginBottom: 24, overflow: "hidden" },
  devImage: { height: 230, justifyContent: "space-between" },
  devLogo: { width: 200, height: 94, marginLeft: 12, marginBottom: 8 },
  devTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14 },
  devPill: { backgroundColor: "rgba(14,26,20,0.6)", borderRadius: 100, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: "rgba(233,206,159,0.3)" },
  devPillText: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase", color: onPhoto.gold },
  devDate: { fontFamily: fonts.bodyMed, fontSize: 11.5, color: onPhoto.text, textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 6 },
  devBody: { paddingHorizontal: 18, paddingBottom: 18, paddingTop: 6 },
  devTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: colors.cream },
  devVerse: { fontFamily: fonts.displayItalic, fontSize: 16, color: colors.cream, opacity: 0.92, marginTop: 10, lineHeight: 23 },
  devFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  devRef: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sand, flexShrink: 1 },
  devMeta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sageDim },
  readBtn: { marginTop: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.sand, borderRadius: 100, paddingVertical: 13 },
  readBtnDone: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.lineHi },
  readBtnText: { fontFamily: fonts.bodyMed, fontSize: 14.5, color: colors.pine },

  section: { fontFamily: fonts.display, fontSize: 20, color: colors.cream, marginBottom: 14 },
  actions: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, marginBottom: 26 },
  qa: { alignItems: "center", width: "25%", gap: 8 },
  qaIcon: { width: 60, height: 60, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  qaLabel: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sage },

  tribeCard: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 26 },
  tribeHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 },
  tribeTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.cream },
  tribeSub: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, marginTop: 2 },
  tribeRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  tribeAvatar: { width: 40, height: 40, borderRadius: 20 },
  tribeInitialBox: { backgroundColor: accents.plum, alignItems: "center", justifyContent: "center" },
  tribeInitial: { fontFamily: fonts.display, fontSize: 17, color: "#F5EFE2" },
  tribeName: { fontFamily: fonts.bodyBold, color: colors.cream },
  tribeText: { fontFamily: fonts.body, fontSize: 13.5, color: colors.sage, lineHeight: 19 },
  tribeTime: { fontFamily: fonts.body, fontSize: 11, color: colors.sageDim, marginTop: 2 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(232,93,74,0.15)", borderRadius: 100, paddingHorizontal: 7, paddingVertical: 2 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#E85D4A" },
  liveText: { fontFamily: fonts.bodyBold, fontSize: 9.5, letterSpacing: 1, color: "#E85D4A" },
  todayStrip: { flexDirection: "row", alignItems: "center", backgroundColor: colors.cardHi, borderRadius: 16, padding: 12, marginTop: 6, marginBottom: 6 },
  emptyFace: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.pine2, alignItems: "center", justifyContent: "center" },
  todayBig: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.cream },
  statRow: { flexDirection: "row", gap: 10, marginTop: 4, flexWrap: "wrap" },
  statChip: { fontFamily: fonts.body, fontSize: 12, color: colors.sage },
  emojiBadge: { position: "absolute", right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
  tribeReactOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  tribeReact: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 100, borderWidth: 1, borderColor: colors.lineHi, marginLeft: 8 },
  tribeCount: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.cream },
  familyCard: { marginBottom: 26 },
  familyImage: { minHeight: 230, justifyContent: "flex-end" },
  familyTitle: { fontFamily: fonts.display, fontSize: 22, color: onPhoto.text },
  familyRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 10 },
  familyAvatar: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  familyInitial: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.cream },
  familyText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: onPhoto.sub, lineHeight: 19 },
  familyTime: { fontFamily: fonts.body, fontSize: 11, color: "rgba(245,239,226,0.6)" },

  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  seeAll: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand },
  updateCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 12, marginBottom: 12 },
  updateThumb: { width: 76, height: 76, borderRadius: 14 },
  updateThumbIcon: { backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  updateMeta: { fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 1, color: colors.sand },
  updateTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.cream, marginTop: 4 },
  updateBody: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, lineHeight: 18, marginTop: 3 },
}));
