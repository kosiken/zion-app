// Roots quiz: one question at a time, pass mark 70%, two attempts.
// Used for each week's quiz and the final test.
import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, accents, themed } from "../../src/theme";
import { COURSES, PASS_MARK } from "../../src/data/roots";
import { getRoots, recordQuiz, quizState, courseProgress, fmtClass } from "../../src/lib/roots";
import { loadCourses } from "../../src/lib/rootsContent";
import type { RootsQuestion } from "../../src/data/roots";
import type { QuizState } from "../../src/lib/roots";

function load(id: string): { title: string; questions: RootsQuestion[] } | null {
  if (id.endsWith("-final")) {
    const c = COURSES[id.split("-")[0]];
    return c ? { title: `${c.title.split(":")[0]} final test`, questions: c.final } : null;
  }
  for (const c of Object.values(COURSES)) {
    const w = c.weeks.find((x) => x.id === id);
    if (w) return { title: `Week ${w.n} quiz · ${w.title}`, questions: w.quiz };
  }
  return null;
}
// Shuffle answer order so a second attempt isn't just memory.
function shuffled(questions: RootsQuestion[]): RootsQuestion[] {
  return questions.map((q) => {
    const order = q.options.map((_, i) => i).sort(() => Math.random() - 0.5);
    return { q: q.q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  });
}

export default function Quiz() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [ready, setReady] = useState(false);
  const data = ready ? load(String(id)) : null;
  const qs = useMemo(() => (data ? shuffled(data.questions) : []), [id, ready]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [result, setResult] = useState<(QuizState & { pct: number }) | null>(null);
  const [state, setState] = useState<(QuizState & { blocked: string | null }) | null>(null);
  useEffect(() => {
    (async () => {
      await loadCourses();
      const s = await getRoots();
      const qid = String(id);
      const courseId = qid.split("-")[0];
      const p = courseProgress(s, courseId);
      let blocked: string | null = null;
      if (p) {
        if (qid.endsWith("-final")) { if (!p.canTakeFinal) blocked = "Finish all four weeks (lessons, reflections and quizzes) before the final test."; }
        else {
          const i = p.course.weeks.findIndex((w) => w.id === qid);
          if (i >= 0 && p.enrolled && !p.weeks[i].open) blocked = `Week ${p.course.weeks[i].n} opens on ${fmtClass(p.weeks[i].opensAt ?? Date.now())}.`;
        }
      }
      setState({ ...quizState(s, qid), blocked });
      setReady(true);
    })();
  }, [id]);
  if (!data || !state) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;

  const q = qs[i];
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const right = k === q.answer;
    if (right) setScore((x) => x + 1);
    Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  };
  const next = async () => {
    if (i < qs.length - 1) { setI(i + 1); setPicked(null); return; }
    const pct = score / qs.length;
    const s = await recordQuiz(String(id), pct);
    setResult({ pct, ...quizState(s, String(id)) });
  };

  const Top = (
    <SafeAreaView edges={["top"]} style={st.top}>
      <Pressable onPress={() => router.back()} hitSlop={10} style={st.back} accessibilityLabel="Close"><MaterialCommunityIcons name="close" size={24} color={colors.cream} /></Pressable>
      <Text style={st.topText} numberOfLines={1}>{data.title}</Text>
    </SafeAreaView>
  );

  if (state.blocked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>{Top}
        <View style={st.center}>
          <MaterialCommunityIcons name="lock-clock" size={56} color={accents.sky} />
          <Text style={st.big}>Not open yet</Text>
          <Text style={st.sub}>{state.blocked}</Text>
        </View>
      </View>
    );
  }

  if (state.passed || state.locked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>{Top}
        <View style={st.center}>
          <MaterialCommunityIcons name={state.passed ? "check-decagram" : "lock-outline"} size={56} color={state.passed ? accents.teal : colors.sage} />
          <Text style={st.big}>{state.passed ? `Passed · ${Math.round((state.best ?? 0) * 100)}%` : "No attempts left"}</Text>
          <Text style={st.sub}>{state.passed ? "You've already passed this one." : "Talk to your Roots facilitator. They can go over it with you and reopen it."}</Text>
        </View>
      </View>
    );
  }

  if (result) {
    const passed = result.pct >= PASS_MARK;
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine }}>{Top}
        <View style={st.center}>
          <Text style={[st.score, { color: passed ? accents.teal : accents.ember }]}>{Math.round(result.pct * 100)}%</Text>
          <Text style={st.big}>{passed ? "Well done — you passed!" : "Not quite yet"}</Text>
          <Text style={st.sub}>
            {passed ? `${score} of ${qs.length} correct. Keep going.`
              : result.left > 0 ? `${score} of ${qs.length} correct. You need ${Math.round(PASS_MARK * 100)}%. Go over the lessons and try again: you have ${result.left} attempt left.`
              : `${score} of ${qs.length} correct. Your Roots facilitator will go over it with you and can reopen the quiz.`}
          </Text>
          <Pressable onPress={() => router.back()} style={st.btn}><Text style={st.btnText}>Back to Roots</Text></Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      {Top}
      <View style={st.progress}><View style={[st.progressFill, { width: `${((i + (picked !== null ? 1 : 0)) / qs.length) * 100}%` }]} /></View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
        <Text style={st.count}>Question {i + 1} of {qs.length}{state.tried ? " · final attempt" : ""}</Text>
        <Text style={st.question}>{q.q}</Text>
        {q.options.map((o, k) => {
          const isRight = picked !== null && k === q.answer;
          const isWrong = picked === k && k !== q.answer;
          return (
            <Pressable key={k} onPress={() => choose(k)} style={[st.option, isRight && st.right, isWrong && st.wrong]}>
              <Text style={st.letter}>{"ABCD"[k]}</Text>
              <Text style={st.optionText}>{o}</Text>
              {isRight && <MaterialCommunityIcons name="check-circle" size={20} color={accents.teal} />}
              {isWrong && <MaterialCommunityIcons name="close-circle" size={20} color={accents.ember} />}
            </Pressable>
          );
        })}
      </ScrollView>
      {picked !== null && (
        <SafeAreaView edges={["bottom"]} style={st.bottom}>
          <Pressable onPress={next} style={st.btn}><Text style={st.btnText}>{i < qs.length - 1 ? "Next question" : "See my score"}</Text></Pressable>
        </SafeAreaView>
      )}
    </View>
  );
}

const st = themed(() => ({
  top: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingBottom: 10, backgroundColor: colors.pine2 },
  back: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  topText: { flex: 1, fontFamily: fonts.bodyMed, fontSize: 14, color: colors.cream },
  progress: { height: 4, backgroundColor: colors.line },
  progressFill: { height: 4, backgroundColor: accents.violet },
  count: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: accents.violet },
  question: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, color: colors.cream, marginTop: 10, marginBottom: 20 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.card, marginBottom: 10 },
  right: { borderColor: accents.teal, backgroundColor: accents.teal + "1A" },
  wrong: { borderColor: accents.ember, backgroundColor: accents.ember + "1A" },
  letter: { width: 26, height: 26, borderRadius: 13, textAlign: "center", lineHeight: 26, fontFamily: fonts.bodyBold, fontSize: 12, color: colors.sand, borderWidth: 1, borderColor: colors.lineHi, overflow: "hidden" },
  optionText: { flex: 1, fontFamily: fonts.bodyMed, fontSize: 15, lineHeight: 21, color: colors.cream },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.pine2, borderTopWidth: 1, borderTopColor: colors.line },
  btn: { alignSelf: "stretch", alignItems: "center", paddingVertical: 15, borderRadius: radius.pill, backgroundColor: colors.sand, marginBottom: 10, marginTop: 20 },
  btnText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.onAccent },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30 },
  score: { fontFamily: fonts.display, fontSize: 64 },
  big: { fontFamily: fonts.display, fontSize: 24, color: colors.cream, marginTop: 10, textAlign: "center" },
  sub: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 21, color: colors.sage, marginTop: 10, textAlign: "center" },
}));
