// Bible Study — log what you studied and what you learnt. Saving today's
// entry is the ONLY way to complete the Bible Study habit (no one-tap ticks),
// and every entry is kept in the Bible Study Journal.
import { useEffect, useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Alert, Pressable } from "react-native";
import { ScrollView } from "../src/components/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import { Button } from "../src/components/ui";
import { ScreenHeader, Input } from "../src/components/form";
import StoryShare, { ShareStoryButton } from "../src/components/VerseStory";
import { getJSON, KEYS } from "../src/lib/storage";
import { saveEntry, getEntry, deleteEntry, KINDS } from "../src/lib/journal";
import { markHabit } from "../src/lib/streaks";
import type { MarkHabitResult } from "../src/lib/streaks";
import type { LocalJournalEntry } from "../src/lib/journal";
import type { StudyEntry } from "@zion/models";

type StudyLocal = LocalJournalEntry & StudyEntry;
import { syncMyScore } from "../src/lib/leaderboard";
import { prettyDate, todayKey } from "../src/lib/dates";

const MIN_LEARNT = 25; // a sentence or two, so a blank tap can't count

export default function Study() {
  const router = useRouter();
  const { id, passage: prefill } = useLocalSearchParams<{ id?: string; passage?: string }>();
  const [entry, setEntry] = useState<StudyLocal | null>(null);
  const [passage, setPassage] = useState(prefill ? String(prefill) : "");
  const [learnt, setLearnt] = useState("");
  const [revelation, setRevelation] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebrate, setCelebrate] = useState<MarkHabitResult | null>(null);
  const [sharing, setSharing] = useState(false);
  const [myName, setMyName] = useState("");
  useEffect(() => { getJSON<{ name?: string }>(KEYS.profile).then((p) => setMyName(String(p?.name || "").trim().split(/\s+/)[0] || "")).catch(() => {}); }, []);
  const canShare = passage.trim().length > 0 && learnt.trim().length >= MIN_LEARNT;

  useEffect(() => {
    if (!id) return;
    getEntry(String(id)).then((found) => {
      const e = found as StudyLocal | null;
      if (!e) return;
      setEntry(e);
      setPassage(e.passage || "");
      setLearnt(e.learnt || "");
      setRevelation(e.revelation || "");
    });
  }, [id]);

  const errs = {
    passage: !passage.trim() ? "Tell us the book, chapter, passage or topic." : null,
    learnt:
      learnt.trim().length < MIN_LEARNT
        ? `Share a little more of what God showed you (at least ${MIN_LEARNT} characters).`
        : null,
  };
  const valid = !errs.passage && !errs.learnt;

  const save = async () => {
    setTried(true);
    if (!valid || busy) return;
    setBusy(true);
    const isNewToday = !entry && true;
    await saveEntry({
      ...(entry || {}),
      kind: KINDS.study,
      passage: passage.trim(),
      learnt: learnt.trim(),
      revelation: revelation.trim(),
      date: entry?.date || todayKey(),
    });
    if (isNewToday) {
      const res = await markHabit("bible", { passage: passage.trim() });
      syncMyScore();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (!res.alreadyDone) {
        setCelebrate(res);
        setTimeout(() => router.back(), 1800);
        return;
      }
    }
    router.back();
  };

  const remove = () => {
    const go = async () => { await deleteEntry(entry!.id); router.back(); };
    if (Platform.OS === "web") { if (confirm("Delete this journal entry?")) go(); return; }
    Alert.alert("Delete entry?", "This journal entry will be removed from all your devices.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: go },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      {sharing && (
        <StoryShare visible kind="study" onClose={() => setSharing(false)} passage={passage.trim()} learnt={learnt.trim()} name={myName}
          date={prettyDate(entry?.date || todayKey())} />
      )}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <ScreenHeader tint={["#1F3550", "#14202A", colors.scrim]}
            onBack={() => router.back()}
            eyebrow={entry ? `Bible study · ${prettyDate(entry.date)}` : `Bible study · ${prettyDate(todayKey())}`}
            title={entry ? "Your study" : "What did you study today?"}
            right={
              <View style={{ flexDirection: "row", gap: 16 }}>
                {canShare && (
                  <Pressable onPress={() => setSharing(true)} hitSlop={10} accessibilityLabel="Share to your story">
                    <MaterialCommunityIcons name="share-variant" size={22} color={colors.sand} />
                  </Pressable>
                )}
                {entry && (
                  <Pressable onPress={remove} hitSlop={10} accessibilityLabel="Delete entry">
                    <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.sageDim} />
                  </Pressable>
                )}
              </View>
            }
          />
          <View style={{ padding: 22 }}>
            {!entry && (
              <Text style={styles.intro}>
                Write down what you studied and what you learnt. Saving it completes today's Bible Study and keeps it in your journal.
              </Text>
            )}
            <Input
              label="What did you study?"
              placeholder="e.g. John 15:1–11 · or a topic like “Abiding in Christ”"
              value={passage}
              onChangeText={setPassage}
              error={tried ? errs.passage : null}
              maxLength={160}
              returnKeyType="next"
            />
            <Input
              label="What did you learn?"
              placeholder="The insights and takeaways God showed you…"
              value={learnt}
              onChangeText={setLearnt}
              multiline
              minHeight={160}
              error={tried ? errs.learnt : null}
              hint={`${learnt.trim().length} characters`}
              maxLength={6000}
            />
            <Input
              label="Revelation or prayer (optional)"
              placeholder="A word to hold on to, or a prayer in response"
              value={revelation}
              onChangeText={setRevelation}
              multiline
              minHeight={100}
              maxLength={4000}
            />
            <Button
              title={entry ? "Save changes" : "Save & complete Bible Study  ✦"}
              onPress={save}
              disabled={busy || (tried && !valid)}
            />
            {canShare && (
              <ShareStoryButton onPress={() => setSharing(true)} style={{ marginTop: 10 }} />
            )}
            {!entry && (
              <Pressable onPress={() => router.push("/(tabs)/bible")} style={styles.openBible}>
                <MaterialCommunityIcons name="book-open-page-variant" size={18} color={colors.sand} />
                <Text style={styles.openBibleText}>Open the Bible</Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {celebrate ? (
        <View style={styles.celebrate} pointerEvents="none">
          <View style={styles.celebrateCard}>
            <MaterialCommunityIcons name="book-cross" size={38} color={colors.sand} />
            <Text style={styles.celebrateTitle}>+{celebrate.pointsEarned} points!</Text>
            <Text style={styles.celebrateSub}>Bible Study complete · saved to your journal</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  intro: { fontFamily: fonts.body, fontSize: 14, color: colors.sage, lineHeight: 21, marginBottom: 20 },
  openBible: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", marginTop: 18, padding: 10 },
  openBibleText: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.sand },
  celebrate: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  celebrateCard: { backgroundColor: colors.cardHi, borderRadius: radius.xl, paddingVertical: 26, paddingHorizontal: 34, alignItems: "center", borderWidth: 1, borderColor: colors.lineHi },
  celebrateTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.sand, marginTop: 10 },
  celebrateSub: { fontFamily: fonts.body, fontSize: 13, color: colors.cream, marginTop: 4, textAlign: "center" },
}));
