// Verse Puzzle — rebuild a scripture by tapping its words in order.
// Verses come from the scripture bank the team manages in the dashboard.
import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { ScrollView } from "../src/components/core";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import { Button } from "../src/components/ui";
import { ScreenHeader } from "../src/components/form";
import { loadContent } from "../src/lib/content";
import { seedVerses } from "../src/data/seed";
import { addGamePoints, GAME_DAILY_CAP } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";
import type { GamePointsResult } from "../src/lib/streaks";
import type { VerseItem } from "../src/types";

const ROUNDS = 3;

function shuffle<T>(a: T[]): T[] {
  for (let attempt = 0; attempt < 8; attempt++) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    // never hand back the answer already solved
    if (a.length < 2 || b.some((x, i) => x !== a[i])) return b;
  }
  return [...a].reverse();
}

// Puzzle-friendly verses: 5–16 words.
function pickVerses(verses: VerseItem[] | null | undefined): VerseItem[] {
  const ok = (verses || []).filter((v) => { const n = String(v.text || "").split(/\s+/).length; return n >= 5 && n <= 16; });
  const pool = ok.length >= ROUNDS ? ok : seedVerses;
  return shuffle(pool).slice(0, ROUNDS);
}

export default function Puzzle() {
  const router = useRouter();
  const [verses, setVerses] = useState<VerseItem[] | null>(null);
  const [round, setRound] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]); // indices into tiles
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<GamePointsResult | null>(null);

  useEffect(() => { loadContent().then((c) => setVerses(pickVerses(c.verses))); }, []);

  const verse = verses?.[round];
  const words = useMemo(() => String(verse?.text || "").split(/\s+/).filter(Boolean), [verse]);
  const tiles = useMemo(() => shuffle(words.map((w, i) => ({ w, i }))), [words]);
  const solved = words.length > 0 && placed.length === words.length;

  const tap = (tileIdx: number) => {
    if (solved || placed.includes(tileIdx)) return;
    const expected = words[placed.length];
    if (tiles[tileIdx].w === expected) {
      Haptics.selectionAsync().catch(() => {});
      const next = [...placed, tileIdx];
      setPlaced(next);
      if (next.length === words.length) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setScore((s) => s + Math.max(2, 10 - mistakes * 2));
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setMistakes((m) => m + 1);
      setWrong(tileIdx);
      setTimeout(() => setWrong(null), 450);
    }
  };

  const nextRound = async () => {
    if (round + 1 < ROUNDS) {
      setRound(round + 1);
      setPlaced([]);
      setMistakes(0);
      return;
    }
    const res = await addGamePoints(score);
    syncMyScore();
    setResult(res);
  };

  if (!verses) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;

  if (result) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>
        <ScreenHeader onBack={() => router.back()} eyebrow="Verse Puzzle" title="Hidden in your heart." />
        <View style={{ padding: 22, alignItems: "center" }}>
          <MaterialCommunityIcons name="puzzle-check" size={56} color={colors.sand} />
          <Text style={styles.big}>{score} points</Text>
          <Text style={styles.sub}>
            {result.award > 0 ? `+${result.award} added to the leaderboard` : `You've reached today's ${GAME_DAILY_CAP} game points — keep playing for joy!`}
          </Text>
          <View style={{ width: "100%", gap: 12, marginTop: 26 }}>
            <Button title="Play again" onPress={() => router.replace("/puzzle")} />
            <Button title="Done" variant="ghost" onPress={() => router.back()} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScreenHeader onBack={() => router.back()} eyebrow={`Verse Puzzle · ${round + 1} of ${ROUNDS}`} title="Put the verse in order." />
        <View style={{ padding: 22 }}>
          <View style={styles.answer}>
            {placed.length === 0 && <Text style={styles.hint}>Tap the words below in the right order</Text>}
            <Text style={styles.answerText}>{placed.map((t) => tiles[t].w).join(" ")}</Text>
            {solved && <Text style={styles.ref}>— {verse!.reference}</Text>}
          </View>

          <View style={styles.tiles}>
            {tiles.map((t, idx) => {
              const used = placed.includes(idx);
              return (
                <Pressable key={idx} onPress={() => tap(idx)} disabled={used} style={[styles.tile, used && styles.tileUsed, wrong === idx && styles.tileWrong]}>
                  <Text style={[styles.tileText, used && { color: colors.sageDim }]}>{t.w}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.meta}>{mistakes === 0 ? "No slips yet ✦" : `${mistakes} slip${mistakes === 1 ? "" : "s"}`} · {score} pts so far</Text>
          {solved && <Button title={round + 1 < ROUNDS ? "Next verse  →" : "See my score"} onPress={nextRound} style={{ marginTop: 18 }} />}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  answer: { minHeight: 130, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.lineHi, borderStyle: "dashed", padding: 18, justifyContent: "center", marginBottom: 22, backgroundColor: "rgba(233,206,159,0.05)" },
  hint: { fontFamily: fonts.body, fontSize: 13, color: colors.sageDim, textAlign: "center" },
  answerText: { fontFamily: fonts.displayItalic, fontSize: 20, lineHeight: 28, color: colors.cream },
  ref: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand, marginTop: 10 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center" },
  tile: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineHi },
  tileUsed: { opacity: 0.35 },
  tileWrong: { borderColor: colors.danger, backgroundColor: "rgba(224,138,122,0.15)" },
  tileText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  meta: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, textAlign: "center", marginTop: 22 },
  big: { fontFamily: fonts.display, fontSize: 32, color: colors.sand, marginTop: 14 },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.cream, marginTop: 6, textAlign: "center" },
}));
