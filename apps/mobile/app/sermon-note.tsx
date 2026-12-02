// Sermon Notes — a notebook, not a form.
//
// A "sermon ticket" (title, preacher, date, series) sits above a sheet of
// paper. Notes are built from blocks — numbered points, scriptures (type a
// reference and the KJV text is pulled in), quotes and free notes — and end
// with "My response": a checklist of what to do with the word. Autosaves
// every few seconds so nothing is lost if the phone locks mid-service.
import { useEffect, useRef, useState, type ComponentRef } from "react";
import type { SermonNoteAction, SermonNoteEntry } from "@zion/models";
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, accents, themed } from "../src/theme";
import { saveEntry, getEntry, deleteEntry, KINDS } from "../src/lib/journal";
import type { JournalDraft, LocalJournalEntry } from "../src/lib/journal";
import { parseReference, refLabel, getChapter } from "../src/lib/bible";
import { prettyDate, todayKey } from "../src/lib/dates";
import { CHURCH } from "../src/config";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
interface BlockKind { label: string; icon: IconName; color: string; placeholder: string }

const BLOCKS: Record<"point" | "scripture" | "quote" | "note", BlockKind> = {
  point: { label: "Point", icon: "format-list-numbered", color: accents.ember, placeholder: "The main point…" },
  scripture: { label: "Scripture", icon: "book-open-page-variant", color: colors.forest, placeholder: "e.g. John 15:5" },
  quote: { label: "Quote", icon: "format-quote-open", color: accents.violet, placeholder: "Something worth remembering…" },
  note: { label: "Note", icon: "text", color: accents.inkSoft, placeholder: "Write freely…" },
};

// The screen also has "quote" blocks, which SermonNoteBlock in models.ts does not list.
type BlockType = keyof typeof BLOCKS;
type NoteBlock = { id: string; type: BlockType; text: string };
type SermonLocal = LocalJournalEntry & SermonNoteEntry;
type Payload = Omit<SermonNoteEntry, "id" | "date" | "createdAt" | "updatedAt" | "blocks"> & Partial<Omit<SermonNoteEntry, "blocks">> & { blocks: NoteBlock[] };

const newId = () => Math.random().toString(36).slice(2, 9);

// The KJV text for a typed reference, or null.
function scriptureText(ref: string) {
  const r = parseReference(ref);
  if (!r) return null;
  const verses = getChapter(r.b, r.c);
  if (!verses.length) return null;
  const from = r.v || 1;
  const to = r.v ? Math.min(r.v2 || r.v, verses.length) : Math.min(3, verses.length);
  const text = verses.slice(from - 1, to).join(" ");
  return { label: refLabel(r.b, r.c, r.v, r.v2), text: r.v ? text : `${text} …`, whole: !r.v };
}

// Older notes (plain text fields) → blocks.
function fromLegacy(e: SermonLocal): { blocks: NoteBlock[]; actions: SermonNoteAction[] } {
  const blocks: NoteBlock[] = [];
  String(e.scriptures || "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean).forEach((ref) => blocks.push({ id: newId(), type: "scripture", text: ref }));
  String(e.notes || "").split(/\n{2,}/).map((s) => s.trim()).filter(Boolean).forEach((t) => blocks.push({ id: newId(), type: "note", text: t }));
  const actions = String(e.takeaways || "").split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean).map((t) => ({ id: newId(), text: t, done: false }));
  return { blocks, actions };
}

export default function SermonNote() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; title?: string; speaker?: string; date?: string }>();
  const [entry, setEntry] = useState<SermonLocal | null>(null);
  const [meta, setMeta] = useState({
    title: params.title ? String(params.title) : "",
    preacher: params.speaker ? String(params.speaker) : CHURCH.pastor || "",
    date: params.date ? String(params.date) : todayKey(),
    series: "",
  });
  const [blocks, setBlocks] = useState<NoteBlock[]>([{ id: newId(), type: "point", text: "" }]);
  const [actions, setActions] = useState<SermonNoteAction[]>([]);
  const [newAction, setNewAction] = useState("");
  const [editMeta, setEditMeta] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState("");
  const dirty = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const touch = () => { dirty.current = true; };

  useEffect(() => {
    if (!params.id) return;
    getEntry(String(params.id)).then((found) => {
      const e = found as SermonLocal | null;
      if (!e) return;
      setEntry(e);
      setMeta({ title: e.title || "", preacher: e.preacher || "", date: e.date || todayKey(), series: e.series || "" });
      if (Array.isArray(e.blocks) && e.blocks.length) { setBlocks(e.blocks as NoteBlock[]); setActions(e.actions || []); }
      else { const l = fromLegacy(e); setBlocks(l.blocks.length ? l.blocks : [{ id: newId(), type: "note", text: "" }]); setActions(l.actions); }
    });
  }, [params.id]);

  const live = meta.date === todayKey();
  const points = blocks.filter((b) => b.type === "point");
  const filled = blocks.filter((b) => b.text.trim());

  // Plain-text copies keep search and the journal preview working.
  const payload = (): Payload => ({
    ...(entry || {}),
    kind: KINDS.sermon,
    title: meta.title.trim(),
    preacher: meta.preacher.trim(),
    date: meta.date.trim() || todayKey(),
    series: meta.series.trim(),
    blocks: blocks.filter((b) => b.text.trim()),
    actions: actions.filter((a) => a.text.trim()),
    scriptures: blocks.filter((b) => b.type === "scripture" && b.text.trim()).map((b) => b.text.trim()).join(", "),
    notes: blocks.filter((b) => b.type !== "scripture" && b.text.trim()).map((b) => (b.type === "point" ? `• ${b.text.trim()}` : b.type === "quote" ? `“${b.text.trim()}”` : b.text.trim())).join("\n\n"),
    takeaways: actions.filter((a) => a.text.trim()).map((a) => `${a.done ? "✓" : "–"} ${a.text.trim()}`).join("\n"),
  });

  // Autosave every 8 s while editing (needs a title). One steady timer reads
  // the latest state through a ref, so constant typing never resets it.
  const latest = useRef<{ payload: () => Payload; title: string } | null>(null);
  latest.current = { payload, title: meta.title };
  useEffect(() => {
    const t = setInterval(async () => {
      const cur = latest.current!;
      if (!dirty.current || !cur.title.trim()) return;
      dirty.current = false;
      const saved = await saveEntry(cur.payload() as JournalDraft); // "quote" blocks: see NoteBlock
      setEntry(saved as SermonLocal);
      setSavedAt(new Date());
    }, 8000);
    return () => clearInterval(t);
  }, []);

  const addBlock = (type: BlockType) => {
    Haptics.selectionAsync().catch(() => {});
    setBlocks((b) => [...b, { id: newId(), type, text: "" }]);
    touch();
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
  };
  const setBlock = (id: string, text: string) => { setBlocks((b) => b.map((x) => (x.id === id ? { ...x, text } : x))); touch(); };
  const removeBlock = (id: string) => { setBlocks((b) => (b.length > 1 ? b.filter((x) => x.id !== id) : [{ ...b[0], text: "" }])); touch(); };
  const addAction = () => {
    if (!newAction.trim()) return;
    setActions((a) => [...a, { id: newId(), text: newAction.trim(), done: false }]);
    setNewAction("");
    touch();
  };
  const toggleAction = (id: string) => { Haptics.selectionAsync().catch(() => {}); setActions((a) => a.map((x) => (x.id === id ? { ...x, done: !x.done } : x))); touch(); };
  const removeAction = (id: string) => { setActions((a) => a.filter((x) => x.id !== id)); touch(); };

  const save = async () => {
    if (!meta.title.trim()) { setEditMeta(true); return setError("Give the sermon a title first."); }
    if (!filled.length && !actions.length) return setError("Add at least one point, scripture, quote or note.");
    setError("");
    await saveEntry(payload() as JournalDraft);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  const remove = () => {
    const go = async () => { await deleteEntry(entry!.id); router.back(); };
    if (Platform.OS === "web") { if (confirm("Delete these sermon notes?")) go(); return; }
    Alert.alert("Delete notes?", "These sermon notes will be removed from all your devices.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: go },
    ]);
  };

  let pointNo = 0;
  return (
    <View style={{ flex: 1, backgroundColor: "#120D17" }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          {/* Top bar */}
          <LinearGradient colors={["#2A1F33", "#120D17"]} style={{ paddingBottom: 8 }}>
            <SafeAreaView edges={["top"]} style={styles.topBar}>
              <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Back">
                <MaterialCommunityIcons name="chevron-left" size={26} color="#F5EFE2" />
              </Pressable>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {live && (
                  <View style={styles.live}><View style={styles.liveDot} /><Text style={styles.liveText}>Live service</Text></View>
                )}
                {entry && (
                  <Pressable onPress={remove} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Delete notes">
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.sage} />
                  </Pressable>
                )}
              </View>
            </SafeAreaView>

            {/* Sermon ticket */}
            <View style={styles.ticket}>
              <View style={styles.ticketStub}>
                <MaterialCommunityIcons name="microphone-variant" size={18} color={accents.parchment} />
                <Text style={styles.stubText}>{prettyDate(meta.date).split(",")[0] || "Sunday"}</Text>
              </View>
              <View style={styles.ticketBody}>
                <Text style={styles.ticketEyebrow}>Sermon notes</Text>
                <TextInput
                  value={meta.title}
                  onChangeText={(v) => { setMeta({ ...meta, title: v }); touch(); }}
                  placeholder="Sermon title"
                  placeholderTextColor="rgba(245,239,226,0.35)"
                  style={styles.ticketTitle}
                  multiline
                  maxLength={120}
                />
                {editMeta ? (
                  <View style={{ gap: 8, marginTop: 8 }}>
                    <MetaInput icon="account-voice" value={meta.preacher} onChange={(v: string) => { setMeta({ ...meta, preacher: v }); touch(); }} placeholder="Preacher" />
                    <MetaInput icon="calendar" value={meta.date} onChange={(v: string) => { setMeta({ ...meta, date: v }); touch(); }} placeholder="YYYY-MM-DD" />
                    <MetaInput icon="bookmark-outline" value={meta.series} onChange={(v: string) => { setMeta({ ...meta, series: v }); touch(); }} placeholder="Series (optional)" />
                    <Pressable onPress={() => setEditMeta(false)}><Text style={styles.metaDone}>Done</Text></Pressable>
                  </View>
                ) : (
                  <Pressable onPress={() => setEditMeta(true)} style={styles.metaRow}>
                    <Text style={styles.metaText} numberOfLines={1}>{meta.preacher || "Preacher"} · {prettyDate(meta.date)}{meta.series ? ` · ${meta.series}` : ""}</Text>
                    <MaterialCommunityIcons name="pencil-outline" size={14} color="rgba(245,239,226,0.55)" />
                  </Pressable>
                )}
              </View>
            </View>
            <View style={styles.countRow}>
              <Count n={points.filter((b) => b.text.trim()).length} label="point" />
              <Count n={blocks.filter((b) => b.type === "scripture" && b.text.trim()).length} label="scripture" />
              <Count n={actions.length} label="action" />
            </View>
          </LinearGradient>

          {/* The paper */}
          <View style={[styles.paper, { marginTop: 0 }]}>
            <View style={styles.margin} />
            {blocks.map((b) => {
              const kind = BLOCKS[b.type];
              if (b.type === "point") pointNo += 1;
              const sc = b.type === "scripture" ? scriptureText(b.text) : null;
              return (
                <View key={b.id} style={styles.block}>
                  <View style={styles.blockHead}>
                    {b.type === "point" ? (
                      <View style={[styles.num, { backgroundColor: kind.color }]}><Text style={styles.numText}>{pointNo}</Text></View>
                    ) : (
                      <MaterialCommunityIcons name={kind.icon} size={16} color={kind.color} />
                    )}
                    <Text style={[styles.blockLabel, { color: kind.color }]}>{kind.label}</Text>
                    <View style={{ flex: 1 }} />
                    <Pressable onPress={() => removeBlock(b.id)} hitSlop={10} accessibilityLabel={`Remove ${kind.label}`}>
                      <MaterialCommunityIcons name="close" size={16} color={accents.parchmentLine} />
                    </Pressable>
                  </View>
                  <TextInput
                    value={b.text}
                    onChangeText={(v) => setBlock(b.id, v)}
                    placeholder={kind.placeholder}
                    placeholderTextColor="#B3A68D"
                    multiline={b.type !== "scripture"}
                    autoCapitalize={b.type === "scripture" ? "words" : "sentences"}
                    style={[
                      styles.input,
                      b.type === "point" && styles.inputPoint,
                      b.type === "quote" && styles.inputQuote,
                      b.type === "scripture" && styles.inputRef,
                    ]}
                  />
                  {b.type === "scripture" && !!b.text.trim() && (
                    sc ? (
                      <View style={styles.verse}>
                        <Text style={styles.verseText}>{sc.text}</Text>
                        <Text style={styles.verseRef}>{sc.label}{sc.whole ? " (opening verses)" : ""} · KJV</Text>
                      </View>
                    ) : (
                      <Text style={styles.hint}>Type a reference like “Romans 8:28” to bring in the verse.</Text>
                    )
                  )}
                </View>
              );
            })}

            {/* Add block */}
            <View style={styles.addRow}>
              {Object.entries(BLOCKS).map(([type, k]) => (
                <Pressable key={type} onPress={() => addBlock(type as BlockType)} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}>
                  <MaterialCommunityIcons name="plus" size={14} color={k.color} />
                  <Text style={[styles.addText, { color: k.color }]}>{k.label}</Text>
                </Pressable>
              ))}
            </View>

            {/* My response */}
            <View style={styles.response}>
              <Text style={styles.responseTitle}>My response</Text>
              <Text style={styles.responseSub}>What will I do with this word?</Text>
              {actions.map((a) => (
                <View key={a.id} style={styles.action}>
                  <Pressable onPress={() => toggleAction(a.id)} style={[styles.check, a.done && styles.checkOn]} hitSlop={6} accessibilityLabel={a.done ? "Mark not done" : "Mark done"}>
                    {a.done && <MaterialCommunityIcons name="check-bold" size={14} color={accents.parchment} />}
                  </Pressable>
                  <Text style={[styles.actionText, a.done && styles.actionDone]}>{a.text}</Text>
                  <Pressable onPress={() => removeAction(a.id)} hitSlop={8} accessibilityLabel="Remove action">
                    <MaterialCommunityIcons name="close" size={15} color="#B3A68D" />
                  </Pressable>
                </View>
              ))}
              <View style={styles.action}>
                <View style={styles.check} />
                <TextInput
                  value={newAction}
                  onChangeText={setNewAction}
                  onSubmitEditing={addAction}
                  returnKeyType="done"
                  blurOnSubmit={false}
                  placeholder="Add an action, then press return"
                  placeholderTextColor="#B3A68D"
                  style={[styles.actionText, { paddingVertical: 4 }]}
                />
              </View>
            </View>
          </View>

          {!!error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>

        {/* Bottom bar */}
        <SafeAreaView edges={["bottom"]} style={styles.bottom}>
          <Text style={styles.saved}>
            {savedAt ? `Saved ${savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : meta.title.trim() ? "Autosaves as you write" : "Add a title to start saving"}
          </Text>
          <Pressable onPress={save} style={({ pressed }) => [styles.saveBtn, pressed && { transform: [{ scale: 0.97 }] }]}>
            <MaterialCommunityIcons name="content-save-outline" size={18} color={colors.pine} />
            <Text style={styles.saveText}>Save to journal</Text>
          </Pressable>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

function MetaInput({ icon, value, onChange, placeholder }: { icon: IconName; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View style={styles.metaInputRow}>
      <MaterialCommunityIcons name={icon} size={15} color="rgba(245,239,226,0.6)" />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="rgba(245,239,226,0.35)" style={styles.metaInput} autoCapitalize="words" />
    </View>
  );
}

function Count({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.count}>
      <Text style={styles.countN}>{n}</Text>
      <Text style={styles.countL}>{n === 1 ? label : `${label}s`}</Text>
    </View>
  );
}

const PAPER = accents.parchment;
const styles = themed(() => ({
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 6 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center" },
  live: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(217,139,122,0.18)", borderRadius: 100, paddingVertical: 6, paddingHorizontal: 12 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FF6B5B" },
  liveText: { fontFamily: fonts.bodyMed, fontSize: 12, color: "#FFB3A8" },

  ticket: { flexDirection: "row", marginHorizontal: 18, marginTop: 16, borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: "rgba(245,239,226,0.12)" },
  ticketStub: { width: 64, backgroundColor: accents.plum, alignItems: "center", justifyContent: "center", gap: 6, borderRightWidth: 1, borderRightColor: "rgba(245,239,226,0.25)", borderStyle: "dashed" },
  stubText: { fontFamily: fonts.bodyMed, fontSize: 10.5, color: accents.parchment, textTransform: "uppercase", letterSpacing: 1, transform: [{ rotate: "-90deg" }], width: 80, textAlign: "center", marginTop: 18 },
  ticketBody: { flex: 1, backgroundColor: "rgba(125,90,140,0.22)", padding: 16 },
  ticketEyebrow: { fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 2, textTransform: "uppercase", color: "#D9C2E6" },
  ticketTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: "#F5EFE2", marginTop: 6, padding: 0 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  metaText: { fontFamily: fonts.body, fontSize: 13, color: "rgba(245,239,226,0.75)", flexShrink: 1 },
  metaInputRow: { flexDirection: "row", alignItems: "center", gap: 8, borderBottomWidth: 1, borderBottomColor: "rgba(245,239,226,0.18)" },
  metaInput: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: "#F5EFE2", paddingVertical: 8 },
  metaDone: { fontFamily: fonts.bodyMed, fontSize: 13, color: "#D9C2E6", alignSelf: "flex-end", padding: 4 },
  countRow: { flexDirection: "row", gap: 10, marginHorizontal: 18, marginTop: 14 },
  count: { flexDirection: "row", alignItems: "baseline", gap: 5, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 100, backgroundColor: "rgba(255,255,255,0.05)" },
  countN: { fontFamily: fonts.display, fontSize: 15, color: "#F5EFE2" },
  countL: { fontFamily: fonts.body, fontSize: 11.5, color: "rgba(245,239,226,0.65)" },

  paper: { backgroundColor: PAPER, marginTop: 18, borderTopLeftRadius: 28, borderTopRightRadius: 28, minHeight: 520, paddingTop: 22, paddingBottom: 30, paddingLeft: 34, paddingRight: 20 },
  margin: { position: "absolute", top: 0, bottom: 0, left: 22, width: 1.5, backgroundColor: "rgba(217,139,122,0.45)" },
  block: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: accents.parchmentLine },
  blockHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  numText: { fontFamily: fonts.bodyBold, fontSize: 12, color: PAPER },
  blockLabel: { fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase" },
  input: { fontFamily: fonts.body, fontSize: 16, lineHeight: 25, color: accents.ink, paddingVertical: 4, paddingHorizontal: 0, minHeight: 32, textAlignVertical: "top" },
  inputPoint: { fontFamily: fonts.display, fontSize: 19, lineHeight: 26 },
  inputQuote: { fontFamily: fonts.displayItalic, fontSize: 18, lineHeight: 27, color: "#4A3A5C" },
  inputRef: { fontFamily: fonts.bodyMed, fontSize: 16, color: colors.forest },
  verse: { marginTop: 8, paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: colors.forest, paddingVertical: 4 },
  verseText: { fontFamily: fonts.displayItalic, fontSize: 15.5, lineHeight: 23, color: accents.ink },
  verseRef: { fontFamily: fonts.bodyMed, fontSize: 11.5, color: accents.inkSoft, marginTop: 6 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: accents.inkSoft, marginTop: 4 },
  addRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 100, borderWidth: 1, borderColor: accents.parchmentLine, backgroundColor: "#FBF7EE" },
  addText: { fontFamily: fonts.bodyMed, fontSize: 13 },

  response: { marginTop: 26, padding: 16, borderRadius: 18, backgroundColor: "#EFE5D0" },
  responseTitle: { fontFamily: fonts.display, fontSize: 20, color: accents.ink },
  responseSub: { fontFamily: fonts.body, fontSize: 12.5, color: accents.inkSoft, marginTop: 2, marginBottom: 8 },
  action: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: "#B3A68D", alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: colors.forest, borderColor: colors.forest },
  actionText: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: accents.ink },
  actionDone: { textDecorationLine: "line-through", color: accents.inkSoft },

  error: { fontFamily: fonts.body, fontSize: 13, color: colors.danger, textAlign: "center", marginTop: 14 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 10, backgroundColor: "rgba(14,26,20,0.96)", borderTopWidth: 1, borderTopColor: colors.line },
  saved: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, flex: 1, paddingBottom: 10 },
  saveBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.sand, borderRadius: 100, paddingVertical: 11, paddingHorizontal: 18, marginBottom: 10 },
  saveText: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.pine },
}));
