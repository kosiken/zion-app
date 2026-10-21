import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, radius } from "../src/theme";
import { Button } from "../src/components/ui";
import { loadMyResults, loadSetQuestions, submitAttempt } from "../src/lib/trivia";
import { BUNDLED_SET_ID } from "../src/data/trivia";
import type { SubmitOutcome, TriviaAnswer, TriviaQuestion } from "../src/types";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { useSession } from "../src/lib/session";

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
  const { user } = useSession();
  const params = useLocalSearchParams<{ setId?: string; title?: string; retryable?: string }>();
  const setId = typeof params.setId === "string" && params.setId ? params.setId : BUNDLED_SET_ID;
  const title = typeof params.title === "string" ? params.title : "";
  const retryable = params.retryable !== "0";
  const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error" | "completed">("loading");
  const [completedBest, setCompletedBest] = useState<{ score: number; total: number } | null>(null);
  const answers = useRef<TriviaAnswer[]>([]);
  const submitting = useRef(false);
  const [serverBest, setServerBest] = useState<string | null>(null);
  const [submit, setSubmit] = useState<"pending" | SubmitOutcome>("pending");
  const [attempt, setAttempt] = useState(0);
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
    setStatus("loading");
    // One-try sets: show the completed state if already played (the server enforces this too).
    const played = retryable ? Promise.resolve(null) : loadMyResults().then((r) => r[setId] ?? null, () => null);
    Promise.all([loadSetQuestions(setId), played])
      .then(([bank, result]) => {
        if (!active) return;
        if (result && result.attempts > 0) {
          setCompletedBest({ score: result.bestScore, total: result.bestTotal });
          setStatus("completed");
          return;
        }
        answers.current = [];
        setQuestions(sample(bank, ROUND));
        setStatus(bank.length > 0 ? "ready" : "empty");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => { active = false; };
  }, [setId, attempt, retryable]);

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
    if (q.id) answers.current.push({ questionId: q.id, choice });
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

  // Bundled questions (no ids) are practice only and never submitted.
  const practice = setId === BUNDLED_SET_ID || questions.some((question) => !question.id);

  const send = useCallback(async () => {
    if (submitting.current) return; // never double-submit
    submitting.current = true;
    setSubmit("pending");
    const profile = (await getJSON(KEYS.profile)) || {};
    const name = profile.name || user?.displayName || "Anonymous";
    const photo = profile.photo || user?.photoURL || null;
    const outcome = await submitAttempt(setId, answers.current, name, photo);
    if (outcome.kind === "ok" && outcome.result.pointsAdded === 0) {
      const mine = await loadMyResults().catch(() => ({}) as Awaited<ReturnType<typeof loadMyResults>>);
      const own = mine[setId];
      setServerBest(own ? `${own.bestScore}/${own.bestTotal}` : null);
    }
    setSubmit(outcome);
    // Only allow another attempt if this one failed in a retryable way.
    submitting.current = outcome.kind === "error" && outcome.retryable ? false : true;
  }, [setId, user]);

  const finish = async () => {
    setPhase("done");
    const prevBest = (await getJSON(KEYS.gameHigh)) || 0;
    const newBest = Math.max(prevBest, score);
    setBest(newBest);
    await setJSON(KEYS.gameHigh, newBest);
    // Trivia no longer adds to local points (those are for habits/streaks only).
    if (practice || !user) setSubmit({ kind: "skipped" });
    else void send();
  };

  if (status === "empty" || status === "error") {
    const empty = status === "empty";
    return (
      <View className="flex-1 items-center justify-center bg-background p-4xl">
        <MaterialCommunityIcons name={empty ? "book-open-blank-variant" : "wifi-off"} size={44} color={colors.sand} />
        <Text className="mt-2xl text-center font-display text-[22px] text-primary">
          {empty ? "No questions yet" : "Couldn't load questions"}
        </Text>
        <Text className="mt-md text-center font-body text-[14px] leading-[21px] text-secondary">
          {empty
            ? `${title || "This set"} doesn't have any questions yet. Check back soon or try another set.`
            : "Check your connection and try again, or play Quick play offline."}
        </Text>
        <View style={{ width: "100%", marginTop: 24, gap: 12 }}>
          {empty ? null : <Button title="Try again" onPress={() => setAttempt((a) => a + 1)} />}
          <Button title="Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  if (status === "completed") {
    return (
      <View className="flex-1 items-center justify-center bg-background p-4xl">
        <MaterialCommunityIcons name="check-decagram" size={44} color={colors.sand} />
        <Text className="mt-2xl text-center font-display text-[22px] text-primary">Already completed</Text>
        <Text className="mt-md text-center font-body text-[14px] leading-[21px] text-secondary">
          {title || "This set"} is one try only.{completedBest != null ? ` You scored ${completedBest.score}/${completedBest.total}.` : ""}
        </Text>
        <View style={{ width: "100%", marginTop: 24, gap: 12 }}>
          <Button title="See leaderboard" variant="green" onPress={() => router.replace("/leaderboard")} />
          <Button title="Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  if (status === "loading" || questions.length === 0) {
    return <View className="flex-1 items-center justify-center bg-background"><Text className="font-body text-secondary">Loading questions…</Text></View>;
  }

  if (phase === "done") {
    const result = typeof submit === "object" && submit.kind === "ok" ? submit.result : null;
    const shownCorrect = result ? result.score : correct;
    const shownTotal = result ? result.total : questions.length;
    const pct = shownTotal > 0 ? Math.round((shownCorrect / shownTotal) * 100) : 0;
    const canPlayAgain = retryable && !(typeof submit === "object" && submit.kind === "already_played");

    let banner: { icon: "check-circle" | "information" | "wifi-off" | "lock"; text: string } | null = null;
    if (practice) banner = { icon: "information", text: "Practice — not counted" };
    else if (submit === "pending") banner = null;
    else if (submit.kind === "skipped") banner = { icon: "information", text: user ? "Leaderboard not connected yet — practice only" : "Sign in to count your score on the leaderboard" };
    else if (submit.kind === "already_played") banner = { icon: "lock", text: `You've already played this set (best ${submit.bestScore}) — no new points` };
    else if (submit.kind === "error") banner = { icon: "wifi-off", text: submit.retryable ? "Couldn't submit — check your connection" : `Couldn't submit — ${submit.message}` };
    else if (!submit.result.cycle) banner = { icon: "check-circle", text: "No active leaderboard cycle — score saved" };
    else if (submit.result.pointsAdded > 0) banner = { icon: "check-circle", text: `+${submit.result.pointsAdded} leaderboard points (${submit.result.cycle.title})` };
    else banner = { icon: "information", text: `Your best on this set is already ${serverBest ?? `${submit.result.score}/${submit.result.total}`} — no new points` };

    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.doneWrap}>
            <View style={styles.trophy}>
              <MaterialCommunityIcons name="trophy" size={54} color={colors.sand} />
            </View>
            <Text className="mt-4xl text-title-lg font-display text-primary">{pct >= 70 ? "Well studied!" : "Keep growing!"}</Text>
            <Text className="mt-lg font-display text-[44px] text-accent">{shownCorrect}/{shownTotal}</Text>
            <Text className="mt-xs font-body text-[15px] text-secondary">
              {pct}% correct{result ? "" : !practice && submit === "pending" ? " · submitting…" : " · on this device"}
            </Text>

            {banner ? (
              <View style={styles.statusBox}>
                <MaterialCommunityIcons name={banner.icon} size={18} color={colors.sand} />
                <Text className="flex-1 text-body-sm font-body-medium text-primary">{banner.text}</Text>
              </View>
            ) : null}

            <View style={styles.doneStats}>
              <View style={styles.doneStat}>
                <Text className="text-title font-display text-primary">{score}</Text>
                <Text className="mt-xs text-center text-micro font-body text-secondary">speed score</Text>
              </View>
              <View style={styles.doneStat}>
                <Text className="text-title font-display text-primary">{best}</Text>
                <Text className="mt-xs text-center text-micro font-body text-secondary">your best speed score</Text>
              </View>
            </View>

            <View style={{ width: "100%", marginTop: 24, gap: 12 }}>
              {typeof submit === "object" && submit.kind === "error" && submit.retryable ? (
                <Button title="Retry submit" onPress={() => void send()} />
              ) : null}
              {canPlayAgain ? (
                <Button title="Play again" onPress={() => router.replace({ pathname: "/game", params: { setId, title, retryable: "1" } })} />
              ) : null}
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
  statusBox: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 20, width: "100%", backgroundColor: "rgba(233,206,159,0.1)", padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)" },
  doneStats: { flexDirection: "row", gap: 14, marginTop: 24, width: "100%" },
  doneStat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 18, alignItems: "center", borderWidth: 1, borderColor: colors.line },
});
