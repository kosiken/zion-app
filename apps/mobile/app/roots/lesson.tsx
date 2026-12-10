// A Roots lesson: video (when the Roots team uploads it), teaching notes,
// scriptures that open in the Bible, and one thing to do this week.
import { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, accents, themed } from "../../src/theme";
import { COURSES } from "../../src/data/roots";
import { getRoots, completeLesson, enroll, courseProgress, fmtClass } from "../../src/lib/roots";
import { loadCourses } from "../../src/lib/rootsContent";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

function find(id: string) {
  for (const c of Object.values(COURSES)) for (const w of c.weeks) {
    const i = w.lessons.findIndex((l) => l.id === id);
    if (i >= 0) return { course: c, week: w, lesson: w.lessons[i], next: w.lessons[i + 1] || null, index: i };
  }
  return null;
}

export default function Lesson() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [lock, setLock] = useState<number | null>(null);
  const [reachedEnd, setReachedEnd] = useState(false);
  useEffect(() => {
    (async () => {
      await loadCourses();
      const s = await getRoots();
      const f = find(String(id));
      setDone(!!s.lessons[String(id)]);
      if (f) {
        const p = courseProgress(s, f.course.id);
        if (!p) return;
        const wp = p.weeks[f.course.weeks.indexOf(f.week)];
        setLock(p.enrolled && !wp.open ? wp.opensAt ?? null : null);
      }
      setReady(true);
    })();
  }, [id]);
  const f = find(String(id));
  if (!f || !ready) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;
  const { week, lesson, next, index } = f;
  const canFinish = done || reachedEnd;
  const words = lesson.notes.join(" ").split(/\s+/).length;
  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!reachedEnd && e.layoutMeasurement.height + e.contentOffset.y >= e.contentSize.height - 160) setReachedEnd(true);
  };

  if (lock) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.pine, alignItems: "center", justifyContent: "center", padding: 30 }}>
        <MaterialCommunityIcons name="lock-clock" size={52} color={accents.sky} />
        <Text style={[st.title, { textAlign: "center", fontSize: 24 }]}>Week {week.n} isn't open yet</Text>
        <Text style={[st.meta, { textAlign: "center", fontSize: 14, lineHeight: 21 }]}>It opens after the earlier live classes, on {fmtClass(lock)}.</Text>
        <Pressable onPress={() => router.back()} style={[st.btn, { alignSelf: "stretch", marginTop: 24 }]}><Text style={st.btnText}>Back to Roots</Text></Pressable>
      </View>
    );
  }

  const finish = async () => {
    if (!canFinish) return;
    await enroll(f.course.id);
    await completeLesson(lesson.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setDone(true);
    if (next) router.replace({ pathname: "/roots/lesson", params: { id: next.id } });
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <SafeAreaView edges={["top"]} style={st.top}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={st.back} accessibilityLabel="Back">
          <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
        </Pressable>
        <Text style={st.topText}>{f.course.title.split(":")[0]} · Week {week.n} · Lesson {index + 1} of {week.lessons.length}</Text>
      </SafeAreaView>
      <ScrollView onScroll={onScroll} scrollEventThrottle={200} contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <Text style={st.kicker}>{week.title.toUpperCase()}</Text>
        <Text style={st.title}>{lesson.title}</Text>
        <Text style={st.meta}>{lesson.video ? "Video + " : ""}{Math.max(2, Math.round(words / 180))} min read · {lesson.scriptures.length} scriptures · 1 action</Text>

        {lesson.video ? (
          <Pressable onPress={() => WebBrowser.openBrowserAsync(lesson.video).catch(() => {})} style={st.video}>
            <View style={st.play}><MaterialCommunityIcons name="play" size={30} color={colors.onAccent} /></View>
            <Text style={st.videoText}>Watch the lesson</Text>
          </Pressable>
        ) : <View style={{ height: 18 }} />}

        {lesson.notes.map((p, i) => p.startsWith("## ")
          ? <Text key={i} style={st.h2}>{p.slice(3)}</Text>
          : <Text key={i} style={[st.para, i === 0 && st.lead]}>{p}</Text>)}

        <Text style={st.label}>READ IT FOR YOURSELF</Text>
        <View style={st.chips}>
          {lesson.scriptures.map((r) => (
            <Pressable key={r} onPress={() => router.push({ pathname: "/bible", params: { ref: r } })} style={st.chip}>
              <MaterialCommunityIcons name="book-open-variant" size={14} color={colors.sand} />
              <Text style={st.chipText}>{r}</Text>
            </Pressable>
          ))}
        </View>

        <View style={st.action}>
          <Text style={st.label}>THIS WEEK</Text>
          <Text style={st.actionText}>{lesson.action}</Text>
        </View>
      </ScrollView>
      <SafeAreaView edges={["bottom"]} style={st.bottom}>
        <Pressable onPress={finish} disabled={!canFinish} style={[st.btn, done && { backgroundColor: accents.teal }, !canFinish && { opacity: 0.55 }]}>
          <MaterialCommunityIcons name={done ? "check-bold" : "check"} size={18} color={colors.onAccent} />
          <Text style={st.btnText}>{!canFinish ? "Read to the end to finish" : done ? (next ? "Done · next lesson" : "Done · back to Roots") : next ? "Mark complete · next lesson" : "Mark complete"}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const st = themed(() => ({
  top: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingBottom: 10, backgroundColor: colors.pine2, borderBottomWidth: 1, borderBottomColor: colors.line },
  back: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  topText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sage },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 2, color: accents.ember },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 35, color: colors.cream, marginTop: 6 },
  meta: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, marginTop: 6 },
  video: { marginTop: 18, marginBottom: 20, height: 180, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", padding: 20, gap: 12 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  videoText: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, textAlign: "center" },
  h2: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, color: colors.sand, marginTop: 10, marginBottom: 10 },
  lead: { fontSize: 18, lineHeight: 29, fontFamily: fonts.displayItalic },
  para: { fontFamily: fonts.body, fontSize: 16.5, lineHeight: 27, color: colors.cream, marginBottom: 16 },
  label: { fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 1.8, color: colors.sand, marginTop: 8, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  chipText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.cream },
  action: { marginTop: 24, padding: 16, borderRadius: 18, backgroundColor: accents.ember + "18", borderWidth: 1, borderColor: accents.ember + "55" },
  actionText: { fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 25, color: colors.cream },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.pine2, borderTopWidth: 1, borderTopColor: colors.line },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, borderRadius: radius.pill, backgroundColor: colors.sand, marginBottom: 10 },
  btnText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.onAccent },
}));
