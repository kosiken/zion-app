// Journal — every Bible study and sermon note, newest first, searchable,
// kept on the phone and in the member's account for years to come.
// Layout: photo hero with totals → two "write" cards → filter + search →
// a dated timeline grouped by month.
import { useCallback, useMemo, useState } from "react";
import { View, Text, Pressable, TextInput } from "react-native";
import { ScrollView } from "../src/components/core";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, fonts, radius, themed, accents, onPhoto } from "../src/theme";
import PhotoHero, { PHOTOS } from "../src/components/PhotoHero";
import { listEntries, syncJournal, KINDS } from "../src/lib/journal";
import type { LocalJournalEntry } from "../src/lib/journal";
import type { JournalKind, SermonNoteEntry, StudyEntry } from "@zion/models";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
// Either kind, with the other kind's fields readable as optional (for search/preview).
type EntryView = LocalJournalEntry & Partial<Omit<StudyEntry, "kind">> & Partial<Omit<SermonNoteEntry, "kind">>;
interface KindStyle { label: string; icon: IconName; tone: string; grad: readonly [string, string, ...string[]] }
type Filter = "all" | JournalKind;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const KIND: Record<JournalKind, KindStyle> = {
  [KINDS.study]: { label: "Bible study", icon: "book-open-page-variant", tone: accents.sky, grad: ["#2E5A7A", "#1B3549"] },
  [KINDS.sermon]: { label: "Sermon notes", icon: "microphone-variant", tone: accents.ember, grad: ["#8A4F22", "#4E2C14"] },
};
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: KINDS.study, label: "Studies" },
  { key: KINDS.sermon, label: "Sermons" },
];

export default function Journal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [filter, setFilter] = useState<Filter>(params.tab === "sermon" ? KINDS.sermon : params.tab === "study" ? KINDS.study : "all");
  const [entries, setEntries] = useState<EntryView[]>([]);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    setEntries(await listEntries());
    syncJournal().then(async () => setEntries(await listEntries())).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return entries
      .filter((e) => filter === "all" || e.kind === filter)
      .filter((e) => !s || JSON.stringify([e.passage, e.learnt, e.revelation, e.title, e.preacher, e.scriptures, e.notes, e.takeaways]).toLowerCase().includes(s));
  }, [entries, filter, q]);

  // Group by "Month YYYY", keeping newest-first order.
  const groups = useMemo(() => {
    const out: { key: string; items: EntryView[] }[] = [];
    shown.forEach((e) => {
      const [y, m] = String(e.date || "").split("-");
      const key = y && m ? `${MONTHS[Number(m) - 1]} ${y}` : "Undated";
      if (!out.length || out[out.length - 1].key !== key) out.push({ key, items: [] });
      out[out.length - 1].items.push(e);
    });
    return out;
  }, [shown]);

  const thisMonth = new Date().toISOString().slice(0, 7);
  const stats = {
    study: entries.filter((e) => e.kind === KINDS.study).length,
    sermon: entries.filter((e) => e.kind === KINDS.sermon).length,
    month: entries.filter((e) => String(e.date || "").startsWith(thisMonth)).length,
  };
  const open = (e: EntryView) => router.push({ pathname: e.kind === KINDS.study ? "/study" : "/sermon-note", params: { id: e.id } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <PhotoHero
          source={PHOTOS.devotional}
          tint={["rgba(127,167,201,0.30)", "rgba(7,17,12,0.35)", colors.scrim]}
          height={380}
          onBack={() => router.back()}
          eyebrow="Journal"
          title={"Every word God\nhas spoken to you."}
          titleSize={30}
        >
          <View style={styles.statRow}>
            <Stat value={stats.study} label="Studies" icon="book-open-page-variant" />
            <Stat value={stats.sermon} label="Sermons" icon="microphone-variant" />
            <Stat value={stats.month} label="This month" icon="calendar-heart" />
          </View>
        </PhotoHero>

        <View style={{ paddingHorizontal: 20 }}>
          {/* Write something new */}
          <View style={styles.writeRow}>
            {[KINDS.study, KINDS.sermon].map((k) => (
              <Pressable key={k} onPress={() => router.push(k === KINDS.study ? "/study" : "/sermon-note")} style={({ pressed }) => [styles.write, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
                <LinearGradient colors={KIND[k].grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.writeInner}>
                  <View style={styles.writeIcon}>
                    <MaterialCommunityIcons name={KIND[k].icon} size={20} color={onPhoto.text} />
                  </View>
                  <Text style={styles.writeTitle}>{k === KINDS.study ? "New study" : "New sermon\nnotes"}</Text>
                  <View style={styles.writePlus}>
                    <MaterialCommunityIcons name="plus" size={16} color={KIND[k].grad[1]} />
                  </View>
                </LinearGradient>
              </Pressable>
            ))}
          </View>

          {/* Filter + search */}
          <View style={styles.search}>
            <MaterialCommunityIcons name="magnify" size={18} color={colors.sageDim} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search passages, sermons, lessons…" placeholderTextColor={colors.sageDim} style={styles.searchInput} />
            {!!q && (
              <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityLabel="Clear search">
                <MaterialCommunityIcons name="close-circle" size={18} color={colors.sageDim} />
              </Pressable>
            )}
          </View>
          <View style={styles.filters}>
            {FILTERS.map((f) => {
              const on = filter === f.key;
              return (
                <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.filter, on && styles.filterOn]}>
                  <Text style={[styles.filterText, on && { color: colors.onAccent }]}>{f.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Timeline */}
          {groups.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialCommunityIcons name={q ? "text-search" : "feather"} size={34} color={colors.sand} />
              <Text style={styles.emptyTitle}>{q ? "Nothing matches that search." : "Your first page is waiting."}</Text>
              <Text style={styles.empty}>
                {q ? "Try a book name, a preacher, or a word you remember writing."
                  : "Write down what God shows you in your study, or take notes during service. Each Bible study you save also completes that day's altar."}
              </Text>
            </View>
          ) : (
            groups.map((g) => (
              <View key={g.key} style={{ marginBottom: 8 }}>
                <View style={styles.monthRow}>
                  <Text style={styles.month}>{g.key}</Text>
                  <View style={styles.monthLine} />
                  <Text style={styles.monthCount}>{g.items.length}</Text>
                </View>
                {g.items.map((e, i) => <Entry key={e.id} e={e} last={i === g.items.length - 1} onPress={() => open(e)} />)}
              </View>
            ))
          )}
          <View style={{ height: 48 }} />
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label, icon }: { value: number; label: string; icon: IconName }) {
  return (
    <View style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={16} color={onPhoto.gold} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Entry({ e, last, onPress }: { e: EntryView; last: boolean; onPress: () => void }) {
  const k = KIND[e.kind] || KIND[KINDS.study];
  const [y, m, d] = String(e.date || "").split("-");
  const day = d ? String(Number(d)) : "—";
  const mon = m ? MONTHS[Number(m) - 1].slice(0, 3).toUpperCase() : "";
  const title = e.kind === KINDS.study ? e.passage : e.title;
  const body = e.kind === KINDS.study ? (e.learnt || e.revelation) : (e.takeaways || e.notes);
  const scriptures = e.kind === KINDS.sermon && typeof e.scriptures === "string" ? e.scriptures.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 3) : [];
  return (
    <View style={styles.entryRow}>
      {/* date rail */}
      <View style={styles.rail}>
        <Text style={styles.day}>{day}</Text>
        <Text style={styles.mon}>{mon}</Text>
        {!last && <View style={styles.railLine} />}
      </View>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.entry, pressed && { opacity: 0.85 }]}>
        <View style={[styles.stripe, { backgroundColor: k.tone }]} />
        <View style={{ flex: 1, padding: 14, paddingLeft: 16 }}>
          <View style={styles.kindRow}>
            <MaterialCommunityIcons name={k.icon} size={13} color={k.tone} />
            <Text style={[styles.kind, { color: k.tone }]}>{k.label}</Text>
          </View>
          <Text style={styles.title} numberOfLines={2}>{title || "Untitled"}</Text>
          {e.kind === KINDS.sermon && !!e.preacher && <Text style={styles.meta} numberOfLines={1}>{e.preacher}</Text>}
          {!!body && <Text style={styles.body} numberOfLines={3}>{body}</Text>}
          {scriptures.length > 0 && (
            <View style={styles.chips}>
              {scriptures.map((s) => <Text key={s} style={styles.chip} numberOfLines={1}>{s}</Text>)}
            </View>
          )}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.sageDim} style={{ alignSelf: "center", marginRight: 8 }} />
      </Pressable>
    </View>
  );
}

const styles = themed(() => ({
  statRow: { flexDirection: "row", gap: 10, marginTop: 18 },
  stat: { flex: 1, backgroundColor: "rgba(14,26,20,0.55)", borderRadius: radius.md, paddingVertical: 12, alignItems: "center", borderWidth: 1, borderColor: "rgba(245,239,226,0.14)" },
  statValue: { fontFamily: fonts.display, fontSize: 24, color: onPhoto.text, marginTop: 2 },
  statLabel: { fontFamily: fonts.body, fontSize: 11, color: onPhoto.sub, letterSpacing: 0.3 },

  writeRow: { flexDirection: "row", gap: 12, marginTop: 4, marginBottom: 18 },
  write: { flex: 1, borderRadius: 20, overflow: "hidden" },
  writeInner: { padding: 16, minHeight: 118, justifyContent: "space-between" },
  writeIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  writeTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 21, color: onPhoto.text, marginTop: 12 },
  writePlus: { position: "absolute", top: 14, right: 14, width: 26, height: 26, borderRadius: 13, backgroundColor: onPhoto.text, alignItems: "center", justifyContent: "center" },

  search: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.card, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, marginBottom: 12 },
  searchInput: { flex: 1, color: colors.cream, fontFamily: fonts.body, fontSize: 15, paddingVertical: 12 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 20 },
  filter: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  filterOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  filterText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sage },

  monthRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  month: { fontFamily: fonts.displayItalic, fontSize: 17, color: colors.sand },
  monthLine: { flex: 1, height: 1, backgroundColor: colors.line },
  monthCount: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sageDim },

  entryRow: { flexDirection: "row", gap: 12 },
  rail: { width: 40, alignItems: "center", paddingTop: 10 },
  day: { fontFamily: fonts.display, fontSize: 24, lineHeight: 26, color: colors.cream },
  mon: { fontFamily: fonts.bodyMed, fontSize: 10, letterSpacing: 1.5, color: colors.sageDim },
  railLine: { flex: 1, width: 1, backgroundColor: colors.line, marginTop: 8, marginBottom: -4 },
  entry: { flex: 1, flexDirection: "row", backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: "hidden", marginBottom: 12 },
  stripe: { width: 4 },
  kindRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 6 },
  kind: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  meta: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sageDim, marginTop: -2, marginBottom: 6 },
  title: { fontFamily: fonts.display, fontSize: 18, lineHeight: 23, color: colors.cream, marginBottom: 4 },
  body: { fontFamily: fonts.body, fontSize: 13.5, color: colors.sage, lineHeight: 20 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  chip: { fontFamily: fonts.bodyMed, fontSize: 11.5, color: colors.sand, backgroundColor: colors.cardHi, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden", maxWidth: 160 },

  emptyBox: { alignItems: "center", backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 26, marginTop: 4 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 19, color: colors.cream, marginTop: 12, marginBottom: 6, textAlign: "center" },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.sage, textAlign: "center", lineHeight: 21 },
}));
