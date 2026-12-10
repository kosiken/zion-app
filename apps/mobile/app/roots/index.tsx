// Roots Academy — Zion's discipleship path inside the app (Roots department).
// Roots 101 (membership, 4 weeks) is live; 201/301/401 and electives follow.
import { useCallback, useState } from "react";
import { View, Text, Pressable, StyleSheet, TextInput, Linking } from "react-native";
import { ScrollView } from "../../src/components/core";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, accents, themed, onPhoto } from "../../src/theme";
import PhotoHero, { PHOTOS } from "../../src/components/PhotoHero";
import { PATH, ELECTIVES, KEEP_ROOTED, ROOTS_VERSE, PASS_MARK } from "../../src/data/roots";
import { getRoots, syncRoots, enroll, courseProgress, saveReflection, markClass, nextCertificateSunday, classLink, fmtClass, untilText, weeklyLabel } from "../../src/lib/roots";
import { loadCourses } from "../../src/lib/rootsContent";
import { rescheduleAll } from "../../src/lib/notify";
import type { RootsState } from "../../src/lib/roots";
import type { RootsWeek } from "../../src/data/roots";
import type { ComponentProps } from "react";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const TONE: Record<string, string> = { ember: accents.ember, teal: accents.teal, sky: accents.sky, violet: accents.violet };

export default function Roots() {
  const router = useRouter();
  const [s, setS] = useState<RootsState | null>(null);
  const [open, setOpen] = useState<string | null>(null); // expanded week id
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  const [, tick] = useState(0);
  useFocusEffect(useCallback(() => {
    (async () => { await loadCourses(); setS(await getRoots()); await loadCourses({ force: true }); setS(await syncRoots()); })();
    const t = setInterval(() => tick((x) => x + 1), 30000); // keep "starts in…" and locks current
    return () => clearInterval(t);
  }, []));
  if (!s) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;

  const p = courseProgress(s, "101");
  if (!p) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;
  const up = p.upcoming, live = p.liveNow;
  const weekName = (ids: string[]) => ids.map((id) => `Week ${p.course.weeks.find((w) => w.id === id)?.n}`).join(" and ");
  const certSunday = nextCertificateSunday();
  const say = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2600); };

  const start = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setS(await enroll("101"));
    setOpen(p.course.weeks[0].id);
    rescheduleAll().catch(() => {}); // adds the live-class reminders
  };
  const goNext = () => {
    const n = p.next;
    if (!n) return;
    if (n.kind === "lesson") router.push({ pathname: "/roots/lesson", params: { id: n.lesson.id } });
    else if (n.kind === "quiz") router.push({ pathname: "/roots/quiz", params: { id: n.week.id } });
    else if (n.kind === "final") router.push({ pathname: "/roots/quiz", params: { id: "101-final" } });
    else if (n.kind === "wait") { setOpen(n.week.id); say(`Week ${n.week.n} opens ${untilText(n.at)}`); }
    else setOpen(n.week.id);
  };
  // Joining during class time counts as attendance for your current week.
  const joinClass = async () => {
    const wk = (live || up)?.week || p.course.weeks[0];
    if (live && p.enrolled) {
      setS(await markClass(wk.id));
      say(`Attendance marked for Week ${wk.n} ✓`);
    } else if (!live) say(`Class opens 15 minutes before it starts · ${up ? fmtClass(up.start) : ""}`);
    Linking.openURL(classLink(p.course, wk.id)).catch(() => {});
  };
  const reflect = async (w: RootsWeek) => {
    const t = (drafts[w.id] ?? s.reflections[w.id]?.text ?? "").trim();
    if (t.length < 15) return say("Write a little more — a sentence or two.");
    setS(await saveReflection(w.id, t));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    say("Reflection saved ✓");
  };

  const nextLabel = !p.next ? null
    : p.next.kind === "lesson" ? `Week ${p.next.week.n} · ${p.next.lesson.title}`
    : p.next.kind === "reflection" ? `Week ${p.next.week.n} · Write your reflection`
    : p.next.kind === "quiz" ? `Week ${p.next.week.n} · Take the quiz`
    : p.next.kind === "wait" ? `Week ${p.next.week.n} opens ${untilText(p.next.at)}`
    : "Take the final test";

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
        <PhotoHero source={PHOTOS.family} height={430} onBack={() => router.back()}
          tint={["rgba(143,201,160,0.25)", "rgba(7,17,12,0.35)", colors.scrim]}
          eyebrow="Roots Academy" title={"Rooted in Christ.\nAt home in Zion."} titleSize={30}
          subtitle={`“${ROOTS_VERSE.text}” — ${ROOTS_VERSE.ref}`}>
          {p.enrolled ? (
            <Pressable onPress={goNext} style={st.heroCard}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={st.heroKicker}>ROOTS 101 · MEMBERSHIP</Text>
                <Text style={st.heroPct}>{Math.round(p.pct * 100)}%</Text>
              </View>
              <View style={st.bar}><View style={[st.barFill, { width: `${Math.max(4, Math.round(p.pct * 100))}%` }]} /></View>
              {p.graduated ? (
                <Text style={st.heroNext}>You've graduated 🎓 Your certificate is ready.</Text>
              ) : nextLabel ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 }}>
                  <Text style={st.heroNext} numberOfLines={1}>Next: {nextLabel}</Text>
                  <MaterialCommunityIcons name="arrow-right" size={16} color={onPhoto.gold} />
                </View>
              ) : (
                <Text style={st.heroNext}>Attend {p.needed} live classes to graduate ({p.classes}/{p.needed}).</Text>
              )}
            </Pressable>
          ) : (
            <Pressable onPress={start} style={st.startBtn}>
              <MaterialCommunityIcons name="sprout" size={18} color={colors.onAccent} />
              <Text style={st.startText}>Start Roots 101 · 4 weeks</Text>
            </Pressable>
          )}
        </PhotoHero>

        <View style={{ paddingHorizontal: 20 }}>
          {!p.enrolled && (
            <View style={st.card}>
              <Text style={st.cardTitle}>How Roots 101 works</Text>
              <Text style={[st.note, { marginTop: 6 }]}>Roots 101 is required before you can become a worker in Zion.</Text>
              {[
                ["book-open-page-variant-outline", "Read 3–4 lessons a week, with notes and scriptures that open in the Bible."],
                ["video-outline", `Join the live class each week (${weeklyLabel(p.course, "101-1")} and ${weeklyLabel(p.course, "101-2")} by default).`],
                ["lock-clock", "Weeks 3 and 4 open after the Week 1 and Week 2 classes."],
                ["help-circle-outline", `Write a reflection and pass each week's quiz (${p.course.weeks[0].quiz.length} questions, ${Math.round(PASS_MARK * 100)}%).`],
                ["certificate-outline", `Pass the final test (${p.course.final.length} questions), attend ${p.needed} classes and receive your certificate.`],
                ["hand-heart-outline", "Your certificate qualifies you to become a worker in Zion and serve in a department."],
              ].map(([icon, text], i) => (
                <View key={i} style={[st.row, { alignItems: "flex-start", marginTop: 12 }]}>
                  <View style={st.stepDot}><Text style={st.stepNum}>{i + 1}</Text></View>
                  <MaterialCommunityIcons name={icon as IconName} size={18} color={colors.sand} style={{ marginTop: 2 }} />
                  <Text style={[st.note, { flex: 1, marginTop: 0 }]}>{text}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Live class */}
          <View style={[st.card, live && { borderColor: accents.ember }]}>
            <View style={st.row}>
              <View style={[st.icon, { backgroundColor: (live ? accents.ember : accents.sky) + "22" }]}>
                <MaterialCommunityIcons name="video-outline" size={22} color={live ? accents.ember : accents.sky} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{up ? `Week ${up.week.n} live class` : "Weekly live class"}</Text>
                <Text style={st.cardSub}>{up ? `${fmtClass(up.start)} · online` : "Online"}</Text>
                <Text style={[st.cardSub, { color: live ? accents.ember : colors.sand, marginTop: 2 }]}>
                  {live ? (Date.now() < live.start ? `Starts ${untilText(live.start)} · join now` : "Live now") : up ? `Starts ${untilText(up.start).split(" · ")[0]}` : "All four classes are done"}
                </Text>
              </View>
              <Pressable onPress={joinClass} style={[st.smallBtn, live && { backgroundColor: accents.ember, borderColor: accents.ember }]}>
                <Text style={[st.smallBtnText, live && { color: "#fff" }]}>{live ? "Join now" : "Class link"}</Text>
              </Pressable>
            </View>
            <Text style={st.note}>Welcome and prayer, teaching, questions, and what to do this week. Join from here during class time and your attendance is marked. Weeks 3 and 4 open after the Week 1 and Week 2 classes. You'll get reminders an hour and 10 minutes before each class.</Text>
          </View>

          {/* Roots 101 */}
          <Text style={st.section}>Roots 101 · Membership</Text>
          <Text style={st.sectionSub}>{p.course.blurb}</Text>
          {p.course.weeks.map((w, i) => {
            const wp = p.weeks[i];
            const isOpen = open === w.id;
            const locked = !p.enrolled || !wp.open;
            const missed = !wp.attended && wp.cls && Date.now() > wp.cls.end;
            return (
              <View key={w.id} style={[st.week, wp.complete && { borderColor: accents.teal + "88" }]}>
                <Pressable onPress={() => setOpen(isOpen ? null : w.id)} style={st.row}>
                  <View style={[st.weekNum, wp.complete && { backgroundColor: accents.teal }, !wp.open && { borderColor: colors.sage }]}>
                    {wp.complete ? <MaterialCommunityIcons name="check-bold" size={16} color={colors.pine} />
                      : !wp.open ? <MaterialCommunityIcons name="lock-outline" size={16} color={colors.sage} />
                      : <Text style={st.weekNumText}>{w.n}</Text>}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.kickerSmall}>WEEK {w.n}</Text>
                    <Text style={[st.cardTitle, !wp.open && { color: colors.sage }]}>{w.title}</Text>
                    <Text style={st.cardSub}>
                      {!wp.open && p.enrolled ? `Opens ${untilText(wp.opensAt ?? Date.now())}` : `${wp.done}/${wp.parts} done · ${w.lessons.length} lessons · quiz · class`}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name={isOpen ? "chevron-up" : "chevron-down"} size={22} color={colors.sage} />
                </Pressable>
                {isOpen && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={st.note}>{w.summary}</Text>
                    {!wp.open && p.enrolled && (
                      <View style={st.lockBox}>
                        <MaterialCommunityIcons name="lock-clock" size={20} color={accents.sky} />
                        <Text style={st.lockText}>
                          Week {w.n} opens after the {weekName(wp.deps)} live classes, on {fmtClass(wp.opensAt ?? Date.now())}. Use the time to finish your lessons, reflection and quizzes.
                        </Text>
                      </View>
                    )}
                    {w.lessons.map((l) => (
                      <Pressable key={l.id} disabled={locked} onPress={() => router.push({ pathname: "/roots/lesson", params: { id: l.id } })} style={[st.item, locked && { opacity: 0.5 }]}>
                        <MaterialCommunityIcons name={s.lessons[l.id] ? "check-circle" : "play-circle-outline"} size={22} color={s.lessons[l.id] ? accents.teal : colors.sand} />
                        <Text style={st.itemText}>{l.title}</Text>
                        <Text style={st.itemMeta}>{l.minutes} min</Text>
                      </Pressable>
                    ))}
                    <View style={st.reflect}>
                      <Text style={st.reflectLabel}>REFLECTION</Text>
                      <Text style={st.reflectQ}>{w.reflection}</Text>
                      <TextInput
                        multiline editable={!locked}
                        value={drafts[w.id] ?? s.reflections[w.id]?.text ?? ""}
                        onChangeText={(t) => setDrafts((d) => ({ ...d, [w.id]: t }))}
                        placeholder="Write a few honest sentences…" placeholderTextColor={colors.sageDim}
                        style={st.reflectInput}
                      />
                      <Pressable onPress={() => reflect(w)} disabled={locked} style={[st.smallBtn, { alignSelf: "flex-end", marginTop: 8 }, wp.reflected && { borderColor: accents.teal }]}>
                        <Text style={[st.smallBtnText, wp.reflected && { color: accents.teal }]}>{wp.reflected ? "Saved ✓ · Update" : "Save reflection"}</Text>
                      </Pressable>
                    </View>
                    <Pressable disabled={locked || wp.quiz.passed || wp.quiz.locked} onPress={() => router.push({ pathname: "/roots/quiz", params: { id: w.id } })} style={[st.item, locked && { opacity: 0.5 }]}>
                      <MaterialCommunityIcons name={wp.quiz.passed ? "check-decagram" : wp.quiz.locked ? "lock-outline" : "help-circle-outline"} size={22} color={wp.quiz.passed ? accents.teal : wp.quiz.locked ? colors.sage : accents.violet} />
                      <Text style={st.itemText}>Week {w.n} quiz · {w.quiz.length} questions</Text>
                      <Text style={st.itemMeta}>
                        {wp.quiz.passed ? `Passed ${Math.round((wp.quiz.best ?? 0) * 100)}%` : wp.quiz.locked ? "See your facilitator" : wp.quiz.tried ? `Best ${Math.round((wp.quiz.best ?? 0) * 100)}% · ${wp.quiz.left} left` : `Pass ${Math.round(PASS_MARK * 100)}%`}
                      </Text>
                    </Pressable>
                    <View style={st.item}>
                      <MaterialCommunityIcons name={wp.attended ? "account-check" : missed ? "account-alert-outline" : "account-clock-outline"} size={22} color={wp.attended ? accents.teal : missed ? accents.ember : colors.sage} />
                      <View style={{ flex: 1 }}>
                        <Text style={st.itemText}>Live class</Text>
                        <Text style={st.itemMeta}>{wp.cls ? fmtClass(wp.cls.start) : weeklyLabel(p.course, w.id)}</Text>
                      </View>
                      <Text style={st.itemMeta}>{wp.attended ? "Attended" : missed ? "Missed · see recording" : wp.cls ? untilText(wp.cls.start) : ""}</Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}

          {/* Final test + certificate */}
          <View style={[st.card, { marginTop: 6 }]}>
            <View style={st.row}>
              <View style={[st.icon, { backgroundColor: colors.sand + "22" }]}>
                <MaterialCommunityIcons name={p.graduated ? "certificate" : "school-outline"} size={22} color={colors.sand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{p.graduated ? "Membership certificate" : "Final test & certificate"}</Text>
                <Text style={st.cardSub}>
                  {p.graduated ? "You can now become a worker in Zion. Tell the Roots team your department, download and share your certificate, and collect the printed one on Certificate Sunday."
                    : p.final.passed ? `Final test passed. Attend ${p.needed} live classes (${p.classes}/${p.needed}) to graduate.`
                    : p.final.locked ? "No attempts left on the final test. Your Roots facilitator will go over it with you."
                    : p.canTakeFinal ? `You've finished all four weeks. Take the final test (${p.course.final.length} questions, pass mark ${Math.round(PASS_MARK * 100)}%).`
                    : `Finish all four weeks, pass the final test (${p.course.final.length} questions) and attend ${p.needed} of ${p.course.weeks.length} live classes.`}
                </Text>
              </View>
            </View>
            {p.graduated ? (
              <Pressable onPress={() => router.push({ pathname: "/roots/certificate", params: { course: "101" } })} style={[st.startBtn, { marginTop: 12 }]}>
                <MaterialCommunityIcons name="certificate-outline" size={18} color={colors.onAccent} />
                <Text style={st.startText}>View my certificate</Text>
              </Pressable>
            ) : p.canTakeFinal && !p.final.passed && !p.final.locked ? (
              <Pressable onPress={() => router.push({ pathname: "/roots/quiz", params: { id: "101-final" } })} style={[st.startBtn, { marginTop: 12 }]}>
                <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.onAccent} />
                <Text style={st.startText}>Take the final test</Text>
              </Pressable>
            ) : null}
            {!!certSunday && (
              <Text style={[st.note, { marginTop: 12 }]}>
                Next Certificate Sunday: {certSunday.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. Printed certificates are presented in service, with photos.
              </Text>
            )}
          </View>

          {/* Learning path */}
          <Text style={st.section}>Your learning path</Text>
          <Text style={st.sectionSub}>Roots walks with you from your first Sunday to leading others.</Text>
          {PATH.map((c, i) => {
            const tone = TONE[c.tone];
            const active = c.id === "101";
            return (
              <View key={c.id} style={st.pathRow}>
                <View style={{ alignItems: "center" }}>
                  <View style={[st.pathDot, { backgroundColor: active ? tone : tone + "22", borderColor: tone }]}>
                    <MaterialCommunityIcons name={c.icon as IconName} size={18} color={active ? colors.pine : tone} />
                  </View>
                  {i < PATH.length - 1 && <View style={[st.pathLine, { backgroundColor: tone + "55" }]} />}
                </View>
                <View style={[st.pathCard, { borderLeftColor: tone }]}>
                  <View style={st.row}>
                    <Text style={[st.cardTitle, { flex: 1 }]}>{c.title}: {c.name}</Text>
                    <Text style={[st.pill, { color: tone, borderColor: tone + "66" }]}>{active ? (p.graduated ? "Done" : "Open now") : c.phase2 ? "Phase 2" : `After ${c.after}`}</Text>
                  </View>
                  <Text style={st.cardSub}>{c.who} · {c.weeks} weeks</Text>
                  <Text style={[st.cardSub, { color: colors.cream, marginTop: 4 }]}>{c.outcome}</Text>
                  {!!c.outline && <Text style={[st.note, { marginTop: 6 }]}>{c.outline.join(" · ")}</Text>}
                </View>
              </View>
            );
          })}

          {/* Electives */}
          <Text style={st.section}>Electives</Text>
          <Text style={st.sectionSub}>Short courses for anyone, any time. Each one earns a badge on your profile. Opening through 2027.</Text>
          <View style={st.grid}>
            {ELECTIVES.map((e, i) => {
              const tone = [accents.ember, accents.teal, accents.sky, accents.violet, accents.rose][i % 5];
              return (
                <View key={e.id} style={st.elective}>
                  <LinearGradient colors={[tone + "33", tone + "08"]} style={StyleSheetFill} />
                  <MaterialCommunityIcons name={e.icon as IconName} size={22} color={tone} />
                  <Text style={st.electiveTitle}>{e.title}</Text>
                  <Text style={st.itemMeta}>{e.weeks} weeks · soon</Text>
                </View>
              );
            })}
          </View>

          {/* Staying rooted */}
          <Text style={st.section}>Staying rooted</Text>
          {KEEP_ROOTED.map((k) => (
            <View key={k.title} style={[st.card, st.row, { alignItems: "flex-start" }]}>
              <View style={[st.icon, { backgroundColor: accents.teal + "22" }]}><MaterialCommunityIcons name={k.icon as IconName} size={20} color={accents.teal} /></View>
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{k.title}</Text>
                <Text style={st.note}>{k.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      {!!toast && <View style={st.toast}><Text style={st.toastText}>{toast}</Text></View>}
    </View>
  );
}

const StyleSheetFill = StyleSheet.absoluteFill;

const st = themed(() => ({
  heroCard: { marginTop: 18, padding: 14, borderRadius: 18, backgroundColor: "rgba(7,17,12,0.55)", borderWidth: 1, borderColor: "rgba(245,239,226,0.18)" },
  heroKicker: { fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 1.8, color: onPhoto.gold },
  heroPct: { fontFamily: fonts.display, fontSize: 20, color: onPhoto.text },
  heroNext: { fontFamily: fonts.bodyMed, fontSize: 13.5, color: onPhoto.text, marginTop: 10, flexShrink: 1 },
  bar: { height: 6, borderRadius: 3, backgroundColor: "rgba(245,239,226,0.15)", marginTop: 10, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3, backgroundColor: onPhoto.gold },
  startBtn: { marginTop: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: radius.pill, backgroundColor: colors.sand },
  startText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.onAccent },
  section: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginTop: 28 },
  sectionSub: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.sage, marginTop: 4, marginBottom: 14 },
  card: { padding: 16, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, marginTop: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.cream },
  cardSub: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.sage, marginTop: 2 },
  note: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 19, color: colors.sage, marginTop: 10 },
  smallBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  smallBtnText: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sand },
  week: { padding: 14, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, marginBottom: 10 },
  weekNum: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: colors.sand, alignItems: "center", justifyContent: "center" },
  weekNumText: { fontFamily: fonts.display, fontSize: 16, color: colors.sand },
  stepDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.sand + "22", alignItems: "center", justifyContent: "center" },
  stepNum: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.sand },
  kickerSmall: { fontFamily: fonts.bodyBold, fontSize: 9.5, letterSpacing: 1.6, color: accents.ember },
  lockBox: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 14, backgroundColor: accents.sky + "14", borderWidth: 1, borderColor: accents.sky + "44", marginTop: 12 },
  lockText: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.cream },
  item: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  itemText: { flex: 1, fontFamily: fonts.bodyMed, fontSize: 14, color: colors.cream },
  itemMeta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sage },
  reflect: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  reflectLabel: { fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 1.6, color: colors.sand },
  reflectQ: { fontFamily: fonts.displayItalic, fontSize: 15, lineHeight: 21, color: colors.cream, marginTop: 4 },
  reflectInput: { marginTop: 10, minHeight: 80, textAlignVertical: "top", padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.lineHi, color: colors.cream, fontFamily: fonts.body, fontSize: 14.5, lineHeight: 21, backgroundColor: colors.pine2 },
  pathRow: { flexDirection: "row", gap: 12 },
  pathDot: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  pathLine: { width: 2, flex: 1, marginVertical: 4 },
  pathCard: { flex: 1, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderLeftWidth: 3, marginBottom: 12 },
  pill: { fontFamily: fonts.bodyMed, fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  elective: { width: "48%", flexGrow: 1, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: "hidden", gap: 6, minHeight: 112 },
  electiveTitle: { fontFamily: fonts.bodyMed, fontSize: 14, lineHeight: 19, color: colors.cream },
  toast: { position: "absolute", bottom: 40, alignSelf: "center", backgroundColor: colors.cardHi, paddingVertical: 12, paddingHorizontal: 20, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  toastText: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.sand },
}));
