import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import { Button } from "../src/components/ui";
import { trivia } from "../src/data/trivia";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { addGamePoints, GAME_DAILY_CAP } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";
import type { GamePointsResult } from "../src/lib/streaks";

const ROUND = 10;
const PER_Q = 15; // seconds

function sample<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

export default function Game() {
  const router = useRouter();
  const [questions] = useState(() => sample(trivia, ROUND));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [time, setTime] = useState(PER_Q);
  const [phase, setPhase] = useState("play"); // play | done
  const [award, setAward] = useState<GamePointsResult | null>(null);
  const [best, setBest] = useState(0);
  const [combo, setCombo] = useState(0);
  const [results, setResults] = useState<boolean[]>([]); // true/false per question
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = questions[idx];

  useEffect(() => {
    if (phase !== "play" || picked !== null) return;
    timer.current = setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          clearInterval(timer.current);
          handlePick(-1); // timeout
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer.current);
  }, [idx, picked, phase]);

  const handlePick = (choice: number) => {
    if (picked !== null) return;
    clearInterval(timer.current);
    setPicked(choice);
    const right = choice === q.answer;
    setResults((r) => [...r, right]);
    if (right) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const gained = 10 + time + (nextCombo >= 3 ? 5 : 0); // speed + combo bonus
      setScore((s) => s + gained);
      setCorrect((c) => c + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setCombo(0);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
    setTimeout(next, 1400);
  };

  const next = async () => {
    if (idx + 1 >= questions.length) {
      await finish();
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
    setTime(PER_Q);
  };

  const finish = async () => {
    setPhase("done");
    const prevBest = (await getJSON<number>(KEYS.gameHigh)) || 0;
    const newBest = Math.max(prevBest, score);
    setBest(newBest);
    await setJSON(KEYS.gameHigh, newBest);
    // Award points toward the leaderboard (capped per day — see streaks.js).
    setAward(await addGamePoints(score));
    syncMyScore();
  };

  if (phase === "done") {
    const pct = Math.round((correct / questions.length) * 100);
    const starCount = pct >= 90 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0;
    return (
      <LinearGradient colors={["#3B2E7E", "#1F1847", "#0E0B1F"]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.doneWrap}>
            <View style={styles.trophy}>
              <MaterialCommunityIcons name="trophy" size={54} color={G.gold} />
            </View>
            <Text style={styles.doneTitle}>{pct >= 70 ? "Well studied!" : "Keep growing!"}</Text>
            <Text style={styles.doneScore}>{score} points</Text>
            <View style={styles.stars}>
              {[0, 1, 2].map((k) => <MaterialCommunityIcons key={k} name={k < starCount ? "star" : "star-outline"} size={30} color={G.gold} />)}
            </View>
            <Text style={styles.doneSub}>{correct} of {questions.length} correct · {pct}%</Text>

            <View style={styles.doneStats}>
              <View style={styles.doneStat}>
                <Text style={styles.doneStatVal}>+{award ? award.award : "…"}</Text>
                <Text style={styles.doneStatLabel}>{award?.capped ? `leaderboard points (max ${GAME_DAILY_CAP} a day)` : "added to your points"}</Text>
              </View>
              <View style={styles.doneStat}>
                <Text style={styles.doneStatVal}>{best}</Text>
                <Text style={styles.doneStatLabel}>your best</Text>
              </View>
            </View>

            <View style={{ width: "100%", marginTop: 24, gap: 12 }}>
              <Button title="Play again" onPress={() => router.replace("/game")} />
              <Button title="See Top of the Tribe" variant="green" onPress={() => router.replace("/leaderboard")} />
              <Button title="Done" variant="green" style={{ backgroundColor: "rgba(255,255,255,0.12)" }} onPress={() => router.back()} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const urgent = time <= 5;
  return (
    <View style={{ flex: 1, backgroundColor: G.bg }}>
      <LinearGradient colors={["#3B2E7E", "#1F1847", "#0E0B1F"]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.close} accessibilityLabel="Quit game">
              <MaterialCommunityIcons name="close" size={22} color={G.text} />
            </Pressable>
            <View style={styles.dots}>
              {questions.map((_, i) => (
                <View key={i} style={[styles.dot, i < results.length && { backgroundColor: results[i] ? G.right : G.wrong }, i === idx && styles.dotNow]} />
              ))}
            </View>
            <View style={styles.scorePill}>
              <MaterialCommunityIcons name="star-four-points" size={14} color={G.gold} />
              <Text style={styles.scoreText}>{score}</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 14 }}>
            <View style={styles.meta}>
              <View style={[styles.ring, { borderColor: urgent ? G.wrong : G.gold }]}>
                <Text style={[styles.ringNum, urgent && { color: G.wrong }]}>{time}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.qCount}>Question {idx + 1} of {questions.length}</Text>
                {!!q.ref && q.ref !== "—" && <Text style={styles.ref}>{q.ref}</Text>}
              </View>
              {combo >= 2 && <View style={styles.combo}><Text style={styles.comboText}>🔥 {combo} in a row</Text></View>}
            </View>

            <View style={styles.qCard}>
              <Text style={styles.question}>{q.q}</Text>
            </View>

            <View style={{ marginTop: 20, gap: 12 }}>
              {q.options.map((opt, i) => {
                const isPicked = picked === i;
                const isAnswer = i === q.answer;
                const reveal = picked !== null;
                let state = "idle";
                if (reveal && isAnswer) state = "correct";
                else if (reveal && isPicked && !isAnswer) state = "wrong";
                else if (reveal) state = "dim";
                return (
                  <Pressable
                    key={i}
                    disabled={picked !== null}
                    onPress={() => handlePick(i)}
                    style={({ pressed }) => [
                      styles.option,
                      state === "correct" && styles.optCorrect,
                      state === "wrong" && styles.optWrong,
                      state === "dim" && { opacity: 0.45 },
                      pressed && { transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <View style={[styles.letter, (state === "correct" || state === "wrong") && { backgroundColor: "rgba(255,255,255,0.25)" }]}>
                      <Text style={styles.letterText}>{"ABCD"[i]}</Text>
                    </View>
                    <Text style={styles.optText}>{opt}</Text>
                    {state === "correct" ? <MaterialCommunityIcons name="check-circle" size={22} color="#FFFFFF" /> : null}
                    {state === "wrong" ? <MaterialCommunityIcons name="close-circle" size={22} color="#FFFFFF" /> : null}
                  </Pressable>
                );
              })}
            </View>
            {picked === -1 && <Text style={styles.timeout}>Time's up! The answer is highlighted.</Text>}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

// The game has its own vivid palette in both light and dark mode.
const G = { bg: "#0E0B1F", text: "#FFFFFF", sub: "rgba(255,255,255,0.7)", gold: "#F2C66D", right: "#3CBF7A", wrong: "#E5594F", card: "rgba(255,255,255,0.08)", line: "rgba(255,255,255,0.14)" };

const styles = themed(() => ({
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 8 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  dots: { flexDirection: "row", gap: 5, flex: 1, justifyContent: "center", marginHorizontal: 10 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.18)" },
  dotNow: { width: 20, backgroundColor: G.gold },
  scorePill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(242,198,109,0.16)", paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill },
  scoreText: { fontFamily: fonts.bodyBold, fontSize: 14, color: G.gold },
  meta: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  ring: { width: 58, height: 58, borderRadius: 29, borderWidth: 4, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.06)" },
  ringNum: { fontFamily: fonts.display, fontSize: 22, color: G.text },
  qCount: { fontFamily: fonts.bodyMed, fontSize: 13, color: G.sub },
  ref: { fontFamily: fonts.bodyMed, fontSize: 11.5, letterSpacing: 1.2, textTransform: "uppercase", color: G.gold, marginTop: 3 },
  combo: { backgroundColor: "rgba(229,89,79,0.2)", borderRadius: 100, paddingVertical: 6, paddingHorizontal: 10 },
  comboText: { fontFamily: fonts.bodyMed, fontSize: 12, color: "#FFB3A8" },
  qCard: { backgroundColor: G.card, borderRadius: 24, borderWidth: 1, borderColor: G.line, padding: 22, minHeight: 130, justifyContent: "center" },
  question: { fontFamily: fonts.display, fontSize: 24, color: G.text, lineHeight: 31 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: G.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: G.line },
  optCorrect: { backgroundColor: G.right, borderColor: G.right },
  optWrong: { backgroundColor: G.wrong, borderColor: G.wrong },
  letter: { width: 34, height: 34, borderRadius: 11, backgroundColor: "rgba(242,198,109,0.18)", alignItems: "center", justifyContent: "center" },
  letterText: { fontFamily: fonts.bodyBold, fontSize: 15, color: G.gold },
  optText: { fontFamily: fonts.bodyMed, fontSize: 16, color: G.text, flex: 1 },
  timeout: { fontFamily: fonts.body, fontSize: 13, color: "#FFB3A8", textAlign: "center", marginTop: 16 },
  doneWrap: { padding: 28, alignItems: "center", flexGrow: 1, justifyContent: "center" },
  trophy: { width: 110, height: 110, borderRadius: 55, backgroundColor: "rgba(242,198,109,0.16)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: G.gold },
  doneTitle: { fontFamily: fonts.display, fontSize: 30, color: G.text, marginTop: 20 },
  doneScore: { fontFamily: fonts.display, fontSize: 48, color: G.gold, marginTop: 8 },
  doneSub: { fontFamily: fonts.body, fontSize: 15, color: G.sub, marginTop: 4 },
  stars: { flexDirection: "row", gap: 8, marginTop: 14 },
  doneStats: { flexDirection: "row", gap: 14, marginTop: 24, width: "100%" },
  doneStat: { flex: 1, backgroundColor: G.card, borderRadius: 18, padding: 18, alignItems: "center", borderWidth: 1, borderColor: G.line },
  doneStatVal: { fontFamily: fonts.display, fontSize: 26, color: G.text },
  doneStatLabel: { fontFamily: fonts.body, fontSize: 11, color: G.sub, marginTop: 4, textAlign: "center" },
}));
