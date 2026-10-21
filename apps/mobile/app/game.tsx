import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, radius } from "../src/theme";
import { Button } from "../src/components/ui";
import { loadTriviaQuestions } from "../src/lib/trivia";
import type { TriviaQuestion } from "../src/types";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { getPoints } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";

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
  const [questions, setQuestions] = useState<TriviaQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [time, setTime] = useState(PER_Q);
  const [phase, setPhase] = useState("play"); // play | done
  const [best, setBest] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = questions[idx];

  useEffect(() => {
    let active = true;
    loadTriviaQuestions().then((bank) => {
      if (active) setQuestions(sample(bank, ROUND));
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (phase !== "play" || picked !== null || questions.length === 0) return;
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
  }, [idx, picked, phase, questions.length]);

  const handlePick = (choice: number) => {
    if (picked !== null) return;
    clearInterval(timer.current);
    setPicked(choice);
    const right = choice === q.answer;
    if (right) {
      const gained = 10 + time; // speed bonus
      setScore((s) => s + gained);
      setCorrect((c) => c + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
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
    const prevBest = (await getJSON(KEYS.gameHigh)) || 0;
    const newBest = Math.max(prevBest, score);
    setBest(newBest);
    await setJSON(KEYS.gameHigh, newBest);
    // award points toward the overall total (feeds leaderboard)
    const pts = await getPoints();
    await setJSON(KEYS.points, pts + score);
    syncMyScore();
  };

  if (questions.length === 0) {
    return <View className="flex-1 items-center justify-center bg-background"><Text className="font-body text-secondary">Loading questions…</Text></View>;
  }

  if (phase === "done") {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.doneWrap}>
            <View style={styles.trophy}>
              <MaterialCommunityIcons name="trophy" size={54} color={colors.sand} />
            </View>
            <Text className="mt-4xl text-title-lg font-display text-primary">{pct >= 70 ? "Well studied!" : "Keep growing!"}</Text>
            <Text className="mt-lg font-display text-[44px] text-accent">{score} points</Text>
            <Text className="mt-xs font-body text-[15px] text-secondary">{correct} of {questions.length} correct · {pct}%</Text>

            <View style={styles.doneStats}>
              <View style={styles.doneStat}>
                <Text className="text-title font-display text-primary">+{score}</Text>
                <Text className="mt-xs text-center text-micro font-body text-secondary">added to your points</Text>
              </View>
              <View style={styles.doneStat}>
                <Text className="text-title font-display text-primary">{best}</Text>
                <Text className="mt-xs text-center text-micro font-body text-secondary">your best</Text>
              </View>
            </View>

            <View style={{ width: "100%", marginTop: 24, gap: 12 }}>
              <Button title="Play again" onPress={() => router.replace("/game")} />
              <Button title="See leaderboard" variant="green" onPress={() => router.replace("/leaderboard")} />
              <Button title="Done" variant="ghost" onPress={() => router.back()} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <LinearGradient colors={["#1C2E23", colors.pine]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.close}>
              <MaterialCommunityIcons name="close" size={22} color={colors.cream} />
            </Pressable>
            <Text className="text-body-sm font-body-medium text-secondary">Question {idx + 1} / {questions.length}</Text>
            <View style={styles.scorePill}>
              <MaterialCommunityIcons name="star-four-points" size={14} color={colors.sand} />
              <Text className="font-body-bold text-[14px] text-accent">{score}</Text>
            </View>
          </View>

          {/* timer bar */}
          <View style={styles.timerTrack}>
            <View style={[styles.timerFill, { width: `${(time / PER_Q) * 100}%`, backgroundColor: time <= 5 ? colors.danger : colors.sand }]} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 22 }}>
            <Text className="font-body-medium text-[12px] uppercase tracking-[1.5px] text-accent">{q.ref}</Text>
            <Text className="mt-xl font-display text-[26px] leading-[32px] text-primary">{q.q}</Text>

            <View style={{ marginTop: 24, gap: 12 }}>
              {q.options.map((opt, i) => {
                const isPicked = picked === i;
                const isAnswer = i === q.answer;
                const reveal = picked !== null;
                let state = "idle";
                if (reveal && isAnswer) state = "correct";
                else if (reveal && isPicked && !isAnswer) state = "wrong";
                return (
                  <Pressable
                    key={i}
                    disabled={picked !== null}
                    onPress={() => handlePick(i)}
                    style={[
                      styles.option,
                      state === "correct" && styles.optCorrect,
                      state === "wrong" && styles.optWrong,
                    ]}
                  >
                    <Text className={`flex-1 font-body-medium text-[16px] ${state === "correct" || state === "wrong" ? "text-pine" : "text-primary"}`}>
                      {opt}
                    </Text>
                    {state === "correct" ? <MaterialCommunityIcons name="check-circle" size={20} color={colors.pine} /> : null}
                    {state === "wrong" ? <MaterialCommunityIcons name="close-circle" size={20} color={colors.pine} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 8 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center" },
  scorePill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(233,206,159,0.12)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  timerTrack: { height: 5, backgroundColor: "rgba(255,255,255,0.08)", marginHorizontal: 20, borderRadius: 3, marginTop: 16, overflow: "hidden" },
  timerFill: { height: 5, borderRadius: 3 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.card, borderRadius: radius.md, padding: 18, borderWidth: 1, borderColor: colors.line },
  optCorrect: { backgroundColor: colors.success, borderColor: colors.success },
  optWrong: { backgroundColor: colors.danger, borderColor: colors.danger },
  doneWrap: { padding: 28, alignItems: "center", flexGrow: 1, justifyContent: "center" },
  trophy: { width: 100, height: 100, borderRadius: 50, backgroundColor: "rgba(233,206,159,0.12)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.lineHi },
  doneStats: { flexDirection: "row", gap: 14, marginTop: 24, width: "100%" },
  doneStat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 18, alignItems: "center", borderWidth: 1, borderColor: colors.line },
});
