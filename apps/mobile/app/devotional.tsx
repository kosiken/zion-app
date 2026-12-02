import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, accents, themed, onPhoto } from "../src/theme";
import PhotoHero, { PHOTOS } from "../src/components/PhotoHero";
import { Button } from "../src/components/ui";
import { loadContent, todaysDevotional, readingMinutes } from "../src/lib/content";
import { markHabit } from "../src/lib/streaks";
import type { MarkHabitResult } from "../src/lib/streaks";
import type { DevotionalItem } from "../src/types";
import { syncMyScore } from "../src/lib/leaderboard";
import { prettyDate, todayKey } from "../src/lib/dates";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import pastorAyo from "../src/assets/pastor-ayo.jpg";
import { CHURCH } from "../src/config";
import StoryShare, { ShareStoryButton } from "../src/components/VerseStory";
import { GIVING } from "../src/config";
import { GlassButton } from "../src/components/PhotoHero";

export default function Devotional() {
  const router = useRouter();
  const [dev, setDev] = useState<DevotionalItem | null>(null);
  const [done, setDone] = useState(false);
  const [celebrate, setCelebrate] = useState<MarkHabitResult | null>(null);
  const [sharing, setSharing] = useState(false);
  // Reading-progress gate: completion unlocks only after scrolling to the end
  // AND spending a reasonable time on the page (a quarter of the estimated
  // reading time, 15–60 s). Stops accidental or skip-to-the-end completions.
  const [progress, setProgress] = useState(0);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const startedAt = useRef(Date.now());
  const viewH = useRef(0);
  const contentH = useRef(0);

  const minSeconds = dev ? Math.min(60, Math.max(15, Math.round(readingMinutes(dev) * 60 * 0.25))) : 15;

  useEffect(() => {
    if (!dev || done) return;
    startedAt.current = Date.now();
    const tick = () => setSecondsLeft(Math.max(0, minSeconds - Math.floor((Date.now() - startedAt.current) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [dev, done, minSeconds]);

  const measure = (y: number) => {
    const max = Math.max(1, contentH.current - viewH.current);
    const p = contentH.current <= viewH.current ? 1 : Math.min(1, Math.max(0, y / max));
    setProgress((prev) => Math.max(prev, p));
    if (p >= 0.97) setReachedEnd(true);
  };
  const unlocked = reachedEnd && secondsLeft === 0;

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      setDev(todaysDevotional(c.devotionals));
      const read = (await getJSON<Record<string, boolean>>(KEYS.readDevotionals)) || {};
      setDone(!!read[todayKey()]);
    })();
  }, []);

  const complete = async () => {
    if (!unlocked || done) return;
    const read = (await getJSON<Record<string, boolean>>(KEYS.readDevotionals)) || {};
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
      <View style={styles.progressTrack} pointerEvents="none">
        <View style={[styles.progressFill, { width: `${Math.round((done ? 1 : progress) * 100)}%` }]} />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={64}
        onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; measure(0); }}
        onContentSizeChange={(_, h) => { contentH.current = h; measure(0); }}
        onScroll={(e) => measure(e.nativeEvent.contentOffset.y)}
      >
        <PhotoHero
          source={PHOTOS.devotionalPastor}
          tint={["rgba(7,17,12,0)", "rgba(7,17,12,0)", colors.scrim]}
          onBack={() => router.back()}
          right={<GlassButton icon="share-variant" label="Share to your story" onPress={() => setSharing(true)} />}
          height={440}
        >
          <Image source={require("../assets/brand/dear-christlike-gold.png")} style={styles.logo} resizeMode="contain" accessibilityLabel="Dear Christlike" />
          <Text style={styles.heroDate}>{prettyDate(todayKey())}</Text>
          <Text style={styles.heroTitle}>{dev.title}</Text>
          <View style={styles.readChip}>
            <MaterialCommunityIcons name="clock-outline" size={13} color={accents.ember} />
            <Text style={styles.readTime}>{readingMinutes(dev)} min read</Text>
          </View>
        </PhotoHero>

        <View style={{ padding: 22 }}>
          <View style={styles.verseCard}>
            <MaterialCommunityIcons name="format-quote-open" size={26} color={colors.sand} />
            <Text style={styles.verse}>{dev.verse}</Text>
            <Text style={styles.verseRef}>— {dev.reference}</Text>
          </View>

          <View style={styles.byline}>
            <Image source={pastorAyo} style={styles.bylineImg} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bylineName}>{CHURCH.pastor}</Text>
              <Text style={styles.bylineRole}>{CHURCH.pastorRole}, Zion</Text>
            </View>
          </View>

          {String(dev.body || "").split("\n").filter(Boolean).map((para, i) => (
            <Text key={i} style={styles.para}>{para}</Text>
          ))}

          {dev.confession ? (
            <View style={styles.confessionCard}>
              <View style={styles.confessionHead}>
                <MaterialCommunityIcons name="account-voice" size={18} color={colors.sand} />
                <Text style={styles.confessionLabel}>Confession</Text>
              </View>
              <Text style={styles.confessionText}>{dev.confession}</Text>
              <Text style={styles.confessionHint}>Say it out loud over your life today.</Text>
            </View>
          ) : null}

          {dev.prayer ? (
            <View style={styles.prayerCard}>
              <Text style={styles.prayerLabel}>Prayer</Text>
              <Text style={styles.prayerText}>{dev.prayer}</Text>
            </View>
          ) : null}

          <View style={{ marginTop: 26 }}>
            {done ? (
              <View style={styles.doneBox}>
                <MaterialCommunityIcons name="check-circle" size={22} color={colors.success} />
                <Text style={styles.doneText}>Completed today — well done!</Text>
              </View>
            ) : unlocked ? (
              <Button title="I've received it  ✦" onPress={complete} />
            ) : (
              <View style={styles.lockedBox}>
                <MaterialCommunityIcons name="book-open-page-variant" size={18} color={colors.sageDim} />
                <Text style={styles.lockedText}>
                  {!reachedEnd
                    ? "Read to the end to complete today's devotional"
                    : `Take a moment with the Word… ${secondsLeft}s`}
                </Text>
              </View>
            )}
            <ShareStoryButton onPress={() => setSharing(true)} style={{ marginTop: 14 }} />
            <Text style={styles.encourage}>
              "Blessed are those who hunger and thirst for righteousness, for they shall be filled." — Matthew 5:6
            </Text>
          </View>
        </View>
      </ScrollView>

      {sharing && (
        <StoryShare visible kind="devotional" onClose={() => setSharing(false)} title={dev.title} text={dev.verse} reference={dev.reference}
          excerpt={String(dev.body || "")} date={prettyDate(todayKey())}
          confession={dev.confession || ""} prayer={dev.prayer || ""} giving={GIVING} />
      )}
      {celebrate ? (
        <View style={styles.celebrate} pointerEvents="none">
          <View style={styles.celebrateCard}>
            <MaterialCommunityIcons name="fire" size={40} color={colors.sand} />
            <Text style={styles.celebrateTitle}>+{celebrate.pointsEarned} points!</Text>
            <Text style={styles.celebrateSub}>
              {celebrate.current}-day streak{celebrate.didAll ? " · all 3 done today! 🏆" : ""}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  loading: { flex: 1, backgroundColor: colors.pine, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 22, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  kicker: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.cream, marginTop: 8, lineHeight: 34 },
  logo: { width: 230, height: 108, marginLeft: -6, marginBottom: 2 },
  heroDate: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2.2, textTransform: "uppercase", color: onPhoto.gold, marginBottom: 6 },
  heroTitle: { fontFamily: fonts.display, fontSize: 25, lineHeight: 29, color: onPhoto.text, textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 12 },
  readChip: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 12, backgroundColor: "rgba(14,26,20,0.5)", borderRadius: 100, paddingVertical: 5, paddingHorizontal: 11 },
  readTime: { fontFamily: fonts.bodyMed, fontSize: 12, color: onPhoto.text },
  progressTrack: { position: "absolute", top: 0, left: 0, right: 0, height: 3, backgroundColor: "rgba(233,206,159,0.12)", zIndex: 10 },
  progressFill: { height: 3, backgroundColor: colors.sand },
  lockedBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, borderStyle: "dashed" },
  lockedText: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, textAlign: "center", flexShrink: 1 },
  verseCard: { backgroundColor: "rgba(232,160,92,0.1)", borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: "rgba(232,160,92,0.28)", marginBottom: 20, marginTop: -6 },
  verse: { fontFamily: fonts.displayItalic, fontSize: 20, color: colors.cream, lineHeight: 28, marginTop: 6 },
  verseRef: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand, marginTop: 10 },
  para: { fontFamily: fonts.body, fontSize: 16, color: colors.cream, lineHeight: 26, marginBottom: 16 },
  byline: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: colors.line },
  bylineImg: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: colors.lineHi },
  bylineName: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  bylineRole: { fontFamily: fonts.body, fontSize: 12, color: colors.sand, marginTop: 2 },
  confessionCard: { marginTop: 8, padding: 20, borderRadius: radius.lg, backgroundColor: "rgba(125,90,140,0.18)", borderWidth: 1, borderColor: "rgba(142,124,195,0.35)", marginBottom: 14 },
  confessionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  confessionLabel: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  confessionText: { fontFamily: fonts.displayItalic, fontSize: 18, color: colors.cream, lineHeight: 26 },
  confessionHint: { fontFamily: fonts.body, fontSize: 12, color: colors.sand, marginTop: 10 },
  prayerCard: { marginTop: 8, padding: 20, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  prayerLabel: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand, marginBottom: 8 },
  prayerText: { fontFamily: fonts.displayItalic, fontSize: 16, color: colors.cream, lineHeight: 24 },
  doneBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: radius.pill, backgroundColor: "rgba(143,201,160,0.12)", borderWidth: 1, borderColor: "rgba(143,201,160,0.3)" },
  doneText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.success },
  encourage: { fontFamily: fonts.displayItalic, fontSize: 13, color: colors.sageDim, textAlign: "center", marginTop: 20, lineHeight: 20 },
  celebrate: { position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" },
  celebrateCard: { backgroundColor: colors.cardHi, borderRadius: radius.xl, paddingVertical: 28, paddingHorizontal: 40, alignItems: "center", borderWidth: 1, borderColor: colors.lineHi },
  celebrateTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.sand, marginTop: 10 },
  celebrateSub: { fontFamily: fonts.body, fontSize: 14, color: colors.cream, marginTop: 4 },
}));
