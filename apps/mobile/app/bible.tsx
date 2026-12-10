// Holy Bible — read by book & chapter, search, bookmark and highlight.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, Modal, TextInput, Share, Platform, ActivityIndicator } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { colors, fonts, radius, accents, themed } from "../src/theme";
import VerseStory from "../src/components/VerseStory";
import { COMMENTARIES, commentaryFor, crossRefsFor, LICENSED, type LicensedId } from "../src/lib/scripture";
import {
  BOOKS, TRANSLATIONS, HIGHLIGHTS, bookById, verseKey, refLabel, getChapter, nextChapter, prevChapter, getChapterIn, compareVerses,
  parseReference, searchBible, getBibleState, updateBibleState, syncBibleState, linkVerses, unlinkVerses,
} from "../src/lib/bible";
import type { BibleBook, ChapterRef, CompareRow, LinkEnd, LocalBibleState, SearchHit, Testament, Translation } from "../src/lib/bible";
import type { CommentaryResult, CrossRef } from "../src/lib/scripture";
import type { VerseLink } from "@zion/models";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type ReaderState = LocalBibleState;
type SheetName = "books" | "search" | "marks" | "translation" | "display";
type InsightTab = "commentary" | "refs" | "links";
/** Verses to explain: the selection, or the last highlight. */
type Passage = { b: number; c: number; verses: number[] };
type Hint = Passage & { ref: string };
type Insight = Passage & { tab: InsightTab };
type CompareData = { ref: string; rows: CompareRow[] | null };
type PickVerse = (b: number, c: number, v?: number | null) => void;

export default function Bible({ inTab = false }: { inTab?: boolean }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ ref?: string }>();
  const [state, setState] = useState<ReaderState | null>(null);
  const [pos, setPos] = useState<ChapterRef | null>(null); // {b, c}
  const [selected, setSelected] = useState<number[]>([]); // verse numbers
  const [flash, setFlash] = useState<number | null>(null);
  const [sheet, setSheet] = useState<SheetName | null>(null); // "books" | "search" | "marks" | "translation"
  const listRef = useRef<FlatList<string>>(null);

  useEffect(() => {
    (async () => {
      await syncBibleState();
      const s = await getBibleState();
      setState(s);
      const fromRef = params.ref ? parseReference(String(params.ref)) : null;
      setPos(fromRef ? { b: fromRef.b, c: fromRef.c } : s.position);
      if (fromRef?.v) setFlash(fromRef.v);
    })();
  }, [params.ref]);

  // Verses of the current chapter in the chosen translation (KJV is instant;
  // others load once from the Zion site and are then kept offline).
  const tr = state?.translation || "KJV";
  const [verses, setVerses] = useState<string[]>([]);
  const [trNote, setTrNote] = useState("");
  const [locked, setLocked] = useState(false); // publisher translation without a licence yet
  const [copyright, setCopyright] = useState("");
  useEffect(() => {
    if (!pos) return;
    let live = true;
    setLocked(false); setCopyright("");
    if (tr === "KJV") { setVerses(getChapter(pos.b, pos.c)); setTrNote(""); return; }
    getChapterIn(tr, pos.b, pos.c).then((r) => {
      if (!live) return;
      setVerses(r.verses);
      setLocked(!!r.locked);
      setCopyright(r.copyright || "");
      setTrNote(r.locked ? "" : r.fallback ? `${tr} couldn't load (offline?) — showing KJV.` : "");
    });
    return () => { live = false; };
  }, [pos, tr]);
  const [story, setStory] = useState<{ text: string; reference: string; translation: string } | null>(null);
  const [readPct, setReadPct] = useState(0);
  useEffect(() => setReadPct(0), [pos]);
  const [compare, setCompare] = useState<CompareData | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null); // { b, c, verses, tab }
  const [hint, setHint] = useState<Hint | null>(null); // "Understand this verse" prompt after highlighting
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), 8000);
    return () => clearTimeout(t);
  }, [hint]);
  const book = pos ? bookById(pos.b) : null;

  const go = useCallback((b: number, c: number, v?: number | null) => {
    setSelected([]);
    setPos({ b, c });
    setFlash(v || null);
    updateBibleState({ position: { b, c } }).then(setState);
    if (!v) listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  // Scroll to and briefly glow a verse after jumping to it.
  useEffect(() => {
    if (!flash || !verses.length) return;
    const t = setTimeout(() => {
      try { listRef.current?.scrollToIndex({ index: Math.max(0, flash - 1), viewPosition: 0.3, animated: true }); } catch {}
    }, 250);
    const t2 = setTimeout(() => setFlash(null), 2600);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [flash, verses]);

  if (!state || !pos) {
    return <View style={styles.loading}><ActivityIndicator color={colors.sand} /></View>;
  }

  const fontSize = state.fontSize || 18;
  // Reading theme: "night" (dark) or "paper" (warm parchment).
  const paper = state.readTheme === "paper";
  const P = paper
    ? { bg: accents.parchment, bar: "#EFE5D0", text: accents.ink, sub: accents.inkSoft, num: accents.emberDeep, line: accents.parchmentLine, icon: accents.ink }
    : { bg: colors.pine, bar: colors.pine2, text: colors.cream, sub: colors.sage, num: colors.sand, line: colors.line, icon: colors.cream };
  const flow = state.layout === "flow";
  const setDisplay = async (patch: Partial<ReaderState>) => setState(await updateBibleState(patch));
  const toggleVerse = (v: number) => {
    Haptics.selectionAsync().catch(() => {});
    setSelected((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v].sort((a, b) => a - b)));
  };
  const selRef = selected.length ? refLabel(pos.b, pos.c, selected[0], selected[selected.length - 1]) : "";

  const setHighlight = async (hid: string | null) => {
    const highlights = { ...state.highlights };
    for (const v of selected) {
      const k = verseKey(pos.b, pos.c, v);
      if (!hid || highlights[k] === hid) delete highlights[k];
      else highlights[k] = hid;
    }
    setState(await updateBibleState({ highlights }));
    // Just highlighted? Offer the commentary and connected verses.
    if (hid) setHint({ b: pos.b, c: pos.c, verses: selected, ref: selRef });
    setSelected([]);
  };
  const understand = (tab: InsightTab = "commentary", from: Passage | null = null) => {
    const t = from || { b: pos.b, c: pos.c, verses: selected };
    setInsight({ ...t, tab });
    setHint(null);
    setSelected([]);
  };
  const toggleBookmark = async () => {
    const bookmarks = { ...state.bookmarks };
    const k = verseKey(pos.b, pos.c, selected[0]);
    if (bookmarks[k]) delete bookmarks[k];
    else bookmarks[k] = { at: Date.now(), to: selected[selected.length - 1] };
    setState(await updateBibleState({ bookmarks }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSelected([]);
  };
  const copy = async () => {
    await Clipboard.setStringAsync(`“${selected.map((v) => verses[v - 1]).join(" ")}” — ${selRef} (${tr})`);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSelected([]);
  };
  const share = () => {
    setStory({ text: selected.map((v) => verses[v - 1]).join(" "), reference: selRef, translation: tr });
    setSelected([]);
  };
  const openCompare = async () => {
    const from = selected[0], to = selected[selected.length - 1];
    setCompare({ ref: selRef, rows: null });
    setCompare({ ref: selRef, rows: await compareVerses(pos.b, pos.c, from, to) });
  };
  const study = () => {
    router.push({ pathname: "/study", params: { passage: selRef } });
    setSelected([]);
  };
  const size = async (d: number) => setState(await updateBibleState({ fontSize: Math.min(28, Math.max(14, fontSize + d)) }));

  const prev = prevChapter(pos.b, pos.c);
  const next = nextChapter(pos.b, pos.c);
  const firstSelBookmarked = selected.length && state.bookmarks[verseKey(pos.b, pos.c, selected[0])];

  return (
    <View style={{ flex: 1, backgroundColor: P.bg }}>
      <SafeAreaView edges={["top"]} style={[styles.top, { backgroundColor: P.bar, borderBottomColor: P.line }]}>
        {!inTab && <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Back">
          <MaterialCommunityIcons name="chevron-left" size={26} color={P.icon} />
        </Pressable>}
        <Pressable onPress={() => setSheet("books")} style={[styles.refBtn, paper && { backgroundColor: "#FBF7EE", borderColor: P.line }]} accessibilityLabel="Choose book and chapter">
          <Text style={[styles.refText, { color: P.text }]} numberOfLines={1}>{book!.name} {pos.c}</Text>
          <MaterialCommunityIcons name="chevron-down" size={18} color={colors.sand} />
        </Pressable>
        <Pressable onPress={() => setSheet("translation")} style={[styles.trBtn, paper && { borderColor: P.line }]} accessibilityLabel="Translation">
          <Text style={[styles.trText, paper && { color: accents.emberDeep }]}>{tr}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setSheet("display")} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Text size and reading style">
          <MaterialCommunityIcons name="format-size" size={21} color={P.icon} />
        </Pressable>
        <Pressable onPress={() => setSheet("search")} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Search the Bible">
          <MaterialCommunityIcons name="magnify" size={22} color={P.icon} />
        </Pressable>
        <Pressable onPress={() => setSheet("marks")} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Bookmarks and highlights">
          <MaterialCommunityIcons name="bookmark-multiple-outline" size={21} color={P.icon} />
        </Pressable>
      </SafeAreaView>

      <View style={[styles.progTrack, { backgroundColor: P.line }]}><View style={[styles.progBar, { width: `${Math.round(readPct * 100)}%` }]} /></View>
      <FlatList
        ref={listRef}
        data={verses}
        onScroll={({ nativeEvent: e }) => { const max = e.contentSize.height - e.layoutMeasurement.height; setReadPct(max > 0 ? Math.min(1, Math.max(0, e.contentOffset.y / max)) : 0); }}
        scrollEventThrottle={64}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 140 }}
        onScrollToIndexFailed={(e) => setTimeout(() => listRef.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: true }), 100)}
        ListHeaderComponent={
          <View style={styles.chHead}>
            <Text style={[styles.chBook, paper && { color: accents.emberDeep }]}>{book!.name}</Text>
            <Text style={[styles.chNum, { color: P.text }]}>{pos.c}</Text>
            {!!trNote && <Text style={[styles.bookMeta, { marginBottom: 6 }]}>{trNote}</Text>}
            <Text style={[styles.chMeta, { color: P.sub }]}>{verses.length} verses · {Math.max(1, Math.round(verses.join(" ").split(/\s+/).length / 220))} min read · {locked ? "KJV" : tr}</Text>
            {locked && (
              <View style={[styles.lockCard, paper && { backgroundColor: "#FBF7EE", borderColor: P.line }]}>
                <MaterialCommunityIcons name="book-lock-outline" size={20} color={colors.sand} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lockTitle, { color: P.text }]}>{LICENSED[tr as LicensedId]?.name} is coming to Zion</Text>
                  <Text style={[styles.lockText, { color: P.sub }]}>
                    {tr} belongs to {LICENSED[tr as LicensedId]?.owner}. It will read right here once Zion's licence is switched on. For now you're reading the KJV.
                  </Text>
                </View>
              </View>
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          if (flow) {
            if (index > 0) return null;
            return (
              <Text style={[styles.verse, styles.flow, { fontSize, lineHeight: Math.round(fontSize * 1.75), color: P.text }]}>
                {verses.map((t, i) => {
                  const v = i + 1, k = verseKey(pos.b, pos.c, v);
                  const hl = HIGHLIGHTS.find((h) => h.id === state.highlights[k]);
                  const isSel = selected.includes(v);
                  return (
                    <Text key={v} onPress={() => toggleVerse(v)} style={[hl && { backgroundColor: hl.color }, isSel && styles.flowSel, flash === v && styles.verseFlash]}>
                      <Text style={[styles.vnumFlow, { color: P.num }]}>{v}{state.bookmarks[k] ? "🔖" : ""}{state.links?.[k]?.length ? "🔗" : ""} </Text>
                      {t}{" "}
                    </Text>
                  );
                })}
              </Text>
            );
          }
          const v = index + 1;
          const k = verseKey(pos.b, pos.c, v);
          const hl = HIGHLIGHTS.find((h) => h.id === state.highlights[k]);
          const isSel = selected.includes(v);
          return (
            <Pressable onPress={() => toggleVerse(v)} style={[styles.verseRow, hl && { backgroundColor: hl.color }, isSel && styles.verseSel, flash === v && styles.verseFlash]}>
              <Text style={[styles.verse, { fontSize, lineHeight: Math.round(fontSize * 1.65), color: P.text }]}>
                <Text style={[styles.vnum, { color: P.num }]}>{v}{state.bookmarks[k] ? " 🔖" : ""}{state.links?.[k]?.length ? " 🔗" : ""}  </Text>
                {item}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <>
          {!!copyright && <Text style={[styles.copyright, { color: P.sub }]}>{copyright}</Text>}
          <View style={{ height: 40 }} />
          </>
        }
      />

      {selected.length > 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.actionBar}>
          <View style={styles.actionHead}>
            <Text style={styles.actionRef}>{selRef}</Text>
            <Pressable onPress={() => setSelected([])} hitSlop={10}><MaterialCommunityIcons name="close" size={20} color={colors.sage} /></Pressable>
          </View>
          <View style={styles.swatches}>
            {HIGHLIGHTS.map((h) => (
              <Pressable key={h.id} onPress={() => setHighlight(h.id)} style={[styles.swatch, { backgroundColor: h.color }]} accessibilityLabel={`Highlight ${h.label}`} />
            ))}
            <Pressable onPress={() => setHighlight(null)} style={[styles.swatch, styles.swatchClear]} accessibilityLabel="Remove highlight">
              <MaterialCommunityIcons name="format-color-marker-cancel" size={16} color={colors.sage} />
            </Pressable>
          </View>
          <Pressable onPress={() => understand("commentary")} style={styles.understand} accessibilityLabel="Commentary and connected verses">
            <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={colors.onAccent} />
            <Text style={styles.understandText}>Understand this verse</Text>
            <Text style={styles.understandSub}>Commentary · Cross-refs · Link</Text>
          </Pressable>
          <View style={styles.actions}>
            <Action icon={firstSelBookmarked ? "bookmark" : "bookmark-outline"} label={firstSelBookmarked ? "Saved" : "Bookmark"} onPress={toggleBookmark} />
            <Action icon="content-copy" label="Copy" onPress={copy} />
            <Action icon={Platform.OS === "ios" ? "export-variant" : "share-variant"} label="Share" onPress={share} />
            <Action icon="compare-horizontal" label="Compare" onPress={openCompare} />
            <Action icon="notebook-edit-outline" label="Study this" onPress={study} />
          </View>
        </SafeAreaView>
      )}

      {!hint && selected.length === 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.navWrap} pointerEvents="box-none">
          <View style={[styles.navPill, paper && { backgroundColor: "#FBF7EE", borderColor: P.line }]}>
            <Pressable disabled={!prev} onPress={() => prev && go(prev.b, prev.c)} style={[styles.navArrow, !prev && { opacity: 0.3 }]} accessibilityLabel="Previous chapter">
              <MaterialCommunityIcons name="chevron-left" size={24} color={paper ? accents.emberDeep : colors.sand} />
            </Pressable>
            <Pressable onPress={() => setSheet("books")} style={styles.navMid}>
              <Text style={[styles.navMidTxt, { color: P.text }]} numberOfLines={1}>{book!.name} {pos.c}</Text>
              <Text style={[styles.navMidSub, { color: P.sub }]} numberOfLines={1}>{next ? `Next: ${bookById(next.b)!.name} ${next.c}` : "End of the Bible"}</Text>
            </Pressable>
            <Pressable disabled={!next} onPress={() => next && go(next.b, next.c)} style={[styles.navArrow, !next && { opacity: 0.3 }]} accessibilityLabel="Next chapter">
              <MaterialCommunityIcons name="chevron-right" size={24} color={paper ? accents.emberDeep : colors.sand} />
            </Pressable>
          </View>
        </SafeAreaView>
      )}

      {hint && selected.length === 0 && (
        <SafeAreaView edges={["bottom"]} style={styles.hintWrap} pointerEvents="box-none">
          <Pressable onPress={() => understand("commentary", hint)} style={styles.hint} accessibilityLabel={`Understand ${hint.ref}`}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={colors.onAccent} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.hintTitle}>Highlighted {hint.ref}</Text>
              <Text style={styles.hintSub}>See what it means and the verses connected to it →</Text>
            </View>
            <Pressable onPress={() => setHint(null)} hitSlop={10} accessibilityLabel="Dismiss"><MaterialCommunityIcons name="close" size={16} color={colors.onAccent} /></Pressable>
          </Pressable>
        </SafeAreaView>
      )}

      <InsightSheet data={insight} state={state} onClose={() => setInsight(null)} onState={setState}
        onGo={(b, c, v) => { setInsight(null); go(b, c, v); }} />
      <BooksSheet visible={sheet === "books"} current={pos} onClose={() => setSheet(null)} onPick={(b: number, c: number) => { setSheet(null); go(b, c); }} />
      <SearchSheet visible={sheet === "search"} current={pos} onClose={() => setSheet(null)} onPick={(b, c, v) => { setSheet(null); go(b, c, v); }} />
      <MarksSheet visible={sheet === "marks"} state={state} onClose={() => setSheet(null)} onPick={(b, c, v) => { setSheet(null); go(b, c, v); }} />
      <TranslationSheet visible={sheet === "translation"} current={tr} onClose={() => setSheet(null)} onPick={async (id: string) => { setSheet(null); setState(await updateBibleState({ translation: id })); }} />
      <CompareSheet data={compare} onClose={() => setCompare(null)} />
      <DisplaySheet visible={sheet === "display"} state={state} onClose={() => setSheet(null)} onChange={setDisplay} />
      {story && <VerseStory visible onClose={() => setStory(null)} text={story.text} reference={story.reference} translation={story.translation} />}
    </View>
  );
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.action}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.cream} />
      <Text style={styles.actionTxt}>{label}</Text>
    </Pressable>
  );
}

function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children?: ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close"><MaterialCommunityIcons name="close" size={22} color={colors.sage} /></Pressable>
          </View>
          {children}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function BooksSheet({ visible, current, onClose, onPick }: { visible: boolean; current: ChapterRef; onClose: () => void; onPick: (b: number, c: number) => void }) {
  const [book, setBook] = useState<BibleBook | null>(null);
  const [testament, setTestament] = useState<Testament>("OT");
  useEffect(() => {
    if (visible) { setBook(null); setTestament(bookById(current.b)!.testament); }
  }, [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title={book ? book.name : "Choose a book"}>
      {book ? (
        <ScrollView contentContainerStyle={styles.grid}>
          <Pressable onPress={() => setBook(null)} style={[styles.cell, styles.cellWide]}><Text style={styles.cellTxt}>← Books</Text></Pressable>
          {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
            <Pressable key={c} onPress={() => onPick(book.id, c)} style={[styles.cell, current.b === book.id && current.c === c && styles.cellOn]}>
              <Text style={[styles.cellTxt, current.b === book.id && current.c === c && { color: colors.pine }]}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <>
          <View style={styles.seg}>
            {([["OT", "Old Testament"], ["NT", "New Testament"]] as const).map(([k, l]) => (
              <Pressable key={k} onPress={() => setTestament(k)} style={[styles.segBtn, testament === k && styles.segOn]}>
                <Text style={[styles.segTxt, testament === k && { color: colors.pine }]}>{l}</Text>
              </Pressable>
            ))}
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
            {BOOKS.filter((b) => b.testament === testament).map((b) => (
              <Pressable key={b.id} onPress={() => (b.chapters === 1 ? onPick(b.id, 1) : setBook(b))} style={styles.bookRow}>
                <Text style={[styles.bookTxt, current.b === b.id && { color: colors.sand }]}>{b.name}</Text>
                <Text style={styles.bookMeta}>{b.chapters}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    </Sheet>
  );
}

function SearchSheet({ visible, current, onClose, onPick }: { visible: boolean; current: ChapterRef; onClose: () => void; onPick: PickVerse }) {
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<string>("all");
  const [results, setResults] = useState<SearchHit[] | null>(null);
  const [progress, setProgress] = useState(0);
  const run = useRef(0);

  const submit = async () => {
    const ref = parseReference(q);
    if (ref) return onPick(ref.b, ref.c, ref.v);
    if (q.trim().length < 2) return;
    const id = ++run.current;
    setResults(null);
    setProgress(0.01);
    const r = await searchBible(q, { scope: scope === "book" ? current.b : scope, onProgress: (p) => run.current === id && setProgress(p) });
    if (run.current === id) { setResults(r); setProgress(0); }
  };

  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  return (
    <Sheet visible={visible} onClose={onClose} title="Search the Bible">
      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={18} color={colors.sageDim} />
        <TextInput value={q} onChangeText={setQ} onSubmitEditing={submit} returnKeyType="search" autoFocus placeholder="Words, or a reference like John 3:16" placeholderTextColor={colors.sageDim} style={styles.searchInput} />
      </View>
      <View style={styles.seg}>
        {[["all", "Whole Bible"], ["OT", "Old"], ["NT", "New"], ["book", bookById(current.b)!.name]].map(([k, l]) => (
          <Pressable key={k} onPress={() => setScope(k)} style={[styles.segBtn, scope === k && styles.segOn]}>
            <Text style={[styles.segTxt, scope === k && { color: colors.pine }]} numberOfLines={1}>{l}</Text>
          </Pressable>
        ))}
      </View>
      {progress > 0 && <View style={styles.prog}><View style={[styles.progFill, { width: `${Math.round(progress * 100)}%` }]} /></View>}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30 }}>
        {results && <Text style={styles.resultCount}>{results.length === 200 ? "200+ verses — showing the first 200" : `${results.length} verse${results.length === 1 ? "" : "s"}`}</Text>}
        {(results || []).map((r) => (
          <Pressable key={`${r.b}-${r.c}-${r.v}`} onPress={() => onPick(r.b, r.c, r.v)} style={styles.result}>
            <Text style={styles.resultRef}>{refLabel(r.b, r.c, r.v)}</Text>
            <Text style={styles.resultTxt} numberOfLines={3}>{markWords(r.text, words)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

function markWords(text: string, words: string[]) {
  if (!words.length) return text;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return text.split(re).map((part, i) => (i % 2 ? <Text key={i} style={{ color: colors.sand, fontFamily: fonts.bodyMed }}>{part}</Text> : part));
}

function MarksSheet({ visible, state, onClose, onPick }: { visible: boolean; state: ReaderState; onClose: () => void; onPick: PickVerse }) {
  const [tab, setTab] = useState("bookmarks");
  const parse = (k: string) => { const [b, c, v] = k.split(":").map(Number); return { b, c, v }; };
  const bookmarks = Object.entries((state.bookmarks || {}) as LocalBibleState["bookmarks"]).sort((a, b) => b[1].at - a[1].at);
  const highlights = Object.entries((state.highlights || {}) as LocalBibleState["highlights"]).map(([k, h]) => ({ ...parse(k), h })).sort((a, b) => a.b - b.b || a.c - b.c || a.v - b.v);
  return (
    <Sheet visible={visible} onClose={onClose} title="Your marks">
      <View style={styles.seg}>
        {[["bookmarks", `Bookmarks · ${bookmarks.length}`], ["highlights", `Highlights · ${highlights.length}`]].map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segBtn, tab === k && styles.segOn]}>
            <Text style={[styles.segTxt, tab === k && { color: colors.pine }]}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {tab === "bookmarks" && (bookmarks.length === 0 ? <Text style={styles.resultCount}>Tap a verse, then Bookmark, to save it here.</Text> :
          bookmarks.map(([k, m]) => { const p = parse(k); return (
            <Pressable key={k} onPress={() => onPick(p.b, p.c, p.v)} style={styles.result}>
              <Text style={styles.resultRef}>{refLabel(p.b, p.c, p.v, m.to)}</Text>
              <Text style={styles.resultTxt} numberOfLines={2}>{getChapter(p.b, p.c)[p.v - 1]}</Text>
            </Pressable>
          ); }))}
        {tab === "highlights" && (highlights.length === 0 ? <Text style={styles.resultCount}>Tap a verse and pick a colour to highlight it.</Text> :
          highlights.map((x) => (
            <Pressable key={`${x.b}:${x.c}:${x.v}`} onPress={() => onPick(x.b, x.c, x.v)} style={[styles.result, { borderLeftWidth: 4, borderLeftColor: HIGHLIGHTS.find((h) => h.id === x.h)?.color || colors.sand }]}>
              <Text style={styles.resultRef}>{refLabel(x.b, x.c, x.v)}</Text>
              <Text style={styles.resultTxt} numberOfLines={2}>{getChapter(x.b, x.c)[x.v - 1]}</Text>
            </Pressable>
          )))}
      </ScrollView>
    </Sheet>
  );
}

// "Understand this verse": classic commentary, cross references and the
// member's own chain of linked verses, for whatever they selected or highlighted.
function InsightSheet({ data, state, onClose, onState, onGo }: { data: Insight | null; state: ReaderState; onClose: () => void; onState: (s: ReaderState) => void; onGo: (b: number, c: number, v?: number | null) => void }) {
  const [tab, setTab] = useState<InsightTab>("commentary");
  const [source, setSource] = useState(state?.commentary || COMMENTARIES[0].id);
  const [note, setNote] = useState<CommentaryResult | null | undefined>(undefined); // undefined = loading, null = none
  const [err, setErr] = useState("");
  const [refs, setRefs] = useState<CrossRef[] | null | undefined>(undefined);
  const [linkRef, setLinkRef] = useState("");
  const [linkNote, setLinkNote] = useState("");
  const [linkErr, setLinkErr] = useState("");
  const [wholeNote, setWholeNote] = useState(false);
  const vs = data?.verses?.length ? data.verses : [1];
  const first = vs[0], last = vs[vs.length - 1];

  useEffect(() => { if (data) { setTab(data.tab || "commentary"); setLinkRef(""); setLinkNote(""); setLinkErr(""); } }, [data]);

  useEffect(() => {
    if (!data || tab !== "commentary") return;
    let live = true;
    setNote(undefined); setErr(""); setWholeNote(false);
    commentaryFor(source, data.b, data.c, first)
      .then((n) => live && setNote(n))
      .catch((e: unknown) => { if (live) { setNote(null); setErr(String((e as { message?: unknown } | null)?.message) === "none" ? "" : "offline"); } });
    return () => { live = false; };
  }, [data, tab, source]);

  useEffect(() => {
    if (!data || tab !== "refs") return;
    let live = true;
    setRefs(undefined);
    crossRefsFor(data.b, data.c, vs).then((r) => live && setRefs(r)).catch(() => live && setRefs(null));
    return () => { live = false; };
  }, [data, tab]);

  if (!data) return null;
  const here = { b: data.b, c: data.c, v: first, v2: last !== first ? last : null };
  const title = refLabel(data.b, data.c, first, last);
  const kjv = getChapter(data.b, data.c).slice(first - 1, last).join(" ");
  const textOf = (r: LinkEnd) => getChapter(r.b, r.c).slice(r.v - 1, r.v2 || r.v).join(" ");
  const links = vs.flatMap((v) => (state?.links?.[verseKey(data.b, data.c, v)] || []).map((l: VerseLink) => ({ ...l, fromV: v })));
  const isLinked = (r: LinkEnd) => links.some((l) => l.b === r.b && l.c === r.c && l.v === r.v);
  const pickSource = async (id: string) => { setSource(id); onState(await updateBibleState({ commentary: id })); };
  const link = async (r: LinkEnd, n = "") => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onState(await linkVerses(here, r, n));
  };
  const unlink = async (l: VerseLink & { fromV: number }) => onState(await unlinkVerses({ b: data.b, c: data.c, v: l.fromV }, l));
  const addLink = async () => {
    const r = parseReference(linkRef);
    if (!r || !r.v) { setLinkErr("Type a verse like Romans 8:28 or Ps 23:1-4"); return; }
    setLinkErr("");
    await link({ b: r.b, c: r.c, v: r.v, v2: r.v2 }, linkNote.trim());
    setLinkRef(""); setLinkNote("");
  };
  const meta = COMMENTARIES.find((c) => c.id === source);

  return (
    <Sheet visible onClose={onClose} title={title}>
      <Text style={styles.insVerse} numberOfLines={4}>“{kjv}”</Text>
      <View style={styles.seg}>
        {([["commentary", "Commentary"], ["refs", "Cross-refs"], ["links", `My links${links.length ? ` · ${links.length}` : ""}`]] as [InsightTab, string][]).map(([k, l]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segBtn, tab === k && styles.segOn]}>
            <Text style={[styles.segTxt, tab === k && { color: colors.pine }]} numberOfLines={1}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30 }}>
        {tab === "commentary" && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 10 }}>
              {COMMENTARIES.map((c) => (
                <Pressable key={c.id} onPress={() => pickSource(c.id)} style={[styles.chip, source === c.id && styles.chipOn]}>
                  <Text style={[styles.chipTxt, source === c.id && { color: colors.pine }]}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={styles.insAbout}>{meta?.about}</Text>
            {note === undefined ? <ActivityIndicator color={colors.sand} style={{ marginVertical: 30 }} />
              : err ? <Text style={styles.resultCount}>Couldn't load the commentary — check your connection. Once a chapter has loaded it also works offline.</Text>
              : !note ? <Text style={styles.resultCount}>{meta?.name} has no note on this verse. Try another commentary above.</Text>
              : (
                <>
                  {note.focus?.length > 0 && (
                    <View style={[styles.insCard, { marginBottom: 10, borderColor: colors.sand }]}>
                      <Text style={styles.insOn}>About verse {first}</Text>
                      {note.focus.map((p, i) => <Text key={i} style={styles.insPara}>{p}</Text>)}
                    </View>
                  )}
                  {note.focus?.length > 0 && !wholeNote ? (
                    <Pressable onPress={() => setWholeNote(true)} style={[styles.chip, { alignSelf: "center" }]}>
                      <Text style={styles.chipTxt}>Read the whole note on verses {note.from}{note.to ? `–${note.to}` : "ff."}</Text>
                    </Pressable>
                  ) : (
                    <View style={styles.insCard}>
                      <Text style={styles.insOn}>{note.from === first && (note.to === first || !note.to) ? `On verse ${first}` : `On verses ${note.from}${note.to ? `–${note.to}` : "ff."}`}</Text>
                      {note.text.map((p, i) => <Text key={i} style={styles.insPara}>{p}</Text>)}
                    </View>
                  )}
                </>
              )}
            <Text style={styles.insCredit}>{meta?.name}'s commentary · public domain · via bible.helloao.org</Text>
          </>
        )}

        {tab === "refs" && (
          <>
            <Text style={styles.insAbout}>Verses across the Bible that speak about the same thing, most helpful first. Tap one to read it, or link it to keep the chain.</Text>
            {refs === undefined ? <ActivityIndicator color={colors.sand} style={{ marginVertical: 30 }} />
              : refs === null ? <Text style={styles.resultCount}>Couldn't load cross references — check your connection.</Text>
              : !refs.length ? <Text style={styles.resultCount}>No cross references for this verse.</Text>
              : refs.map((r) => (
                <View key={`${r.b}:${r.c}:${r.v}`} style={styles.xrefRow}>
                  <Pressable onPress={() => onGo(r.b, r.c, r.v)} style={{ flex: 1 }}>
                    <Text style={styles.resultRef}>{refLabel(r.b, r.c, r.v, r.v2)}</Text>
                    <Text style={styles.resultTxt} numberOfLines={3}>{textOf(r)}</Text>
                  </Pressable>
                  <Pressable onPress={() => !isLinked(r) && link(r)} hitSlop={8} style={[styles.linkBtn, isLinked(r) && styles.linkBtnOn]} accessibilityLabel={isLinked(r) ? "Linked" : `Link ${refLabel(r.b, r.c, r.v)}`}>
                    <MaterialCommunityIcons name={isLinked(r) ? "link-variant" : "link-variant-plus"} size={17} color={isLinked(r) ? colors.pine : colors.sand} />
                  </Pressable>
                </View>
              ))}
            <Text style={styles.insCredit}>Cross references: OpenBible.info (CC BY 4.0) · via bible.helloao.org</Text>
          </>
        )}

        {tab === "links" && (
          <>
            <Text style={styles.insAbout}>Chain together verses that speak about the same thing. A link shows on both verses (🔗), so you can follow the chain from either end.</Text>
            <View style={styles.searchBox}>
              <MaterialCommunityIcons name="link-variant" size={18} color={colors.sageDim} />
              <TextInput value={linkRef} onChangeText={setLinkRef} onSubmitEditing={addLink} placeholder="Link a verse, e.g. Romans 8:28" placeholderTextColor={colors.sageDim} style={styles.searchInput} autoCapitalize="words" returnKeyType="done" />
            </View>
            <TextInput value={linkNote} onChangeText={setLinkNote} placeholder="Why they connect (optional)" placeholderTextColor={colors.sageDim} style={[styles.searchBox, styles.searchInput, { paddingHorizontal: 14 }]} />
            {!!linkErr && <Text style={[styles.resultCount, { color: colors.sand }]}>{linkErr}</Text>}
            <Pressable onPress={addLink} style={styles.lockBtn}><MaterialCommunityIcons name="plus" size={16} color={colors.onAccent} /><Text style={styles.lockBtnText}>Add link</Text></Pressable>
            <View style={{ height: 14 }} />
            {!links.length ? <Text style={styles.resultCount}>No links yet. Add one above, or tap 🔗 on a cross reference.</Text> : links.map((l) => (
              <View key={`${l.fromV}-${l.b}:${l.c}:${l.v}`} style={styles.xrefRow}>
                <Pressable onPress={() => onGo(l.b, l.c, l.v)} style={{ flex: 1 }}>
                  <Text style={styles.resultRef}>{refLabel(l.b, l.c, l.v, l.v2)}{vs.length > 1 ? `  ·  from v${l.fromV}` : ""}</Text>
                  {!!l.note && <Text style={styles.linkNote}>{l.note}</Text>}
                  <Text style={styles.resultTxt} numberOfLines={3}>{textOf(l)}</Text>
                </Pressable>
                <Pressable onPress={() => unlink(l)} hitSlop={8} style={styles.linkBtn} accessibilityLabel="Remove link">
                  <MaterialCommunityIcons name="link-variant-off" size={17} color={colors.sage} />
                </Pressable>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

function CompareSheet({ data, onClose }: { data: CompareData | null; onClose: () => void }) {
  return (
    <Sheet visible={!!data} onClose={onClose} title={data ? `Compare · ${data.ref}` : "Compare"}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {!data?.rows ? <ActivityIndicator color={colors.sand} style={{ marginVertical: 30 }} /> : data.rows.map((r) => (
          <View key={r.id} style={styles.compareRow}>
            <Text style={styles.compareId}>{r.id}</Text>
            <Text style={styles.compareName}>{r.name}</Text>
            <Text style={styles.compareText}>{r.ok ? r.text : "Couldn't load — check your connection."}</Text>
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}

function DisplaySheet({ visible, state, onClose, onChange }: { visible: boolean; state: ReaderState; onClose: () => void; onChange: (patch: Partial<ReaderState>) => void }) {
  const fs = state.fontSize || 18;
  const Opt = ({ on, label, icon, onPress }: { on: boolean; label: string; icon: IconName; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.dispOpt, on && styles.dispOn]}>
      <MaterialCommunityIcons name={icon} size={20} color={on ? colors.onAccent : colors.sage} />
      <Text style={[styles.dispTxt, on && { color: colors.onAccent }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Reading style">
      <Text style={styles.trHead}>Text size</Text>
      <View style={styles.dispRow}>
        <Pressable onPress={() => onChange({ fontSize: Math.max(14, fs - 1) })} style={styles.dispSize}><Text style={[styles.sizeTxt, { fontSize: 14 }]}>A−</Text></Pressable>
        <Text style={[styles.dispPreview, { fontSize: fs, lineHeight: fs * 1.5 }]} numberOfLines={2}>In the beginning was the Word.</Text>
        <Pressable onPress={() => onChange({ fontSize: Math.min(28, fs + 1) })} style={styles.dispSize}><Text style={[styles.sizeTxt, { fontSize: 19 }]}>A+</Text></Pressable>
      </View>
      <Text style={[styles.trHead, { marginTop: 18 }]}>Page</Text>
      <View style={styles.dispRow}>
        <Opt on={state.readTheme !== "paper"} label="Night" icon="weather-night" onPress={() => onChange({ readTheme: "night" })} />
        <Opt on={state.readTheme === "paper"} label="Paper" icon="white-balance-sunny" onPress={() => onChange({ readTheme: "paper" })} />
      </View>
      <Text style={[styles.trHead, { marginTop: 18 }]}>Layout</Text>
      <View style={[styles.dispRow, { marginBottom: 20 }]}>
        <Opt on={state.layout !== "flow"} label="Verse by verse" icon="format-list-numbered" onPress={() => onChange({ layout: "verses" })} />
        <Opt on={state.layout === "flow"} label="Paragraph" icon="text" onPress={() => onChange({ layout: "flow" })} />
      </View>
    </Sheet>
  );
}

function TranslationSheet({ visible, current, onClose, onPick }: { visible: boolean; current: string; onClose: () => void; onPick: (id: string) => void }) {
  const free = TRANSLATIONS.filter((t) => !t.licensed);
  const owned = TRANSLATIONS.filter((t) => t.licensed);
  const Row = (t: Translation) => (
    <Pressable key={t.id} onPress={() => onPick(t.id)} style={[styles.bookRow, t.licensed && !t.available && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.bookTxt, t.id === current && { color: colors.sand }]}>{t.id} · {t.name}</Text>
        <Text style={styles.bookMeta}>
          {t.bundled ? "Built in · works offline" : !t.licensed ? t.note : t.available ? `Licensed · © ${t.owner}` : `© ${t.owner} · coming soon`}
        </Text>
      </View>
      {t.id === current ? <MaterialCommunityIcons name="check" size={20} color={colors.sand} />
        : t.licensed && !t.available ? <MaterialCommunityIcons name="lock-clock" size={16} color={colors.sageDim} /> : null}
    </Pressable>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Translation">
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Text style={styles.trHead}>Free · read offline</Text>
        {free.map(Row)}
        <Text style={[styles.trHead, { marginTop: 18 }]}>Publisher translations</Text>
        {owned.map(Row)}
        <Text style={styles.trNote}>
          KJV, BSB, NHEB and ASV are free to use and work offline. NKJV, AMPC, TPT, NLT, MSG, ESV, NIV and NASB belong to their
          publishers and read right here once Zion's licence is switched on. Until then the app shows the KJV for those.
          Commentary and cross references work with every translation.
        </Text>
      </ScrollView>
    </Sheet>
  );
}

const styles = themed(() => ({
  loading: { flex: 1, backgroundColor: colors.pine, alignItems: "center", justifyContent: "center" },
  top: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 8, paddingBottom: 10, backgroundColor: colors.pine2, borderBottomWidth: 1, borderBottomColor: colors.line },
  iconBtn: { width: 36, height: 40, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  refBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, maxWidth: 160, marginLeft: 2 },
  refText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream, flexShrink: 1 },
  trBtn: { paddingVertical: 8, paddingHorizontal: 9, marginLeft: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  trText: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sand },
  chHead: { alignItems: "center", paddingTop: 30, paddingBottom: 20 },
  chMeta: { fontFamily: fonts.body, fontSize: 12, letterSpacing: 0.4, marginTop: 4 },
  progTrack: { height: 2 },
  progBar: { height: 2, backgroundColor: colors.sand },
  flow: { paddingTop: 4 },
  flowSel: { backgroundColor: "rgba(233,206,159,0.25)", textDecorationLine: "underline", textDecorationStyle: "dotted" },
  vnumFlow: { fontFamily: fonts.bodyBold, fontSize: 10.5 },
  navWrap: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center", paddingBottom: 12 },
  navPill: { flexDirection: "row", alignItems: "center", gap: 4, padding: 5, borderRadius: radius.pill, backgroundColor: colors.cardHi, borderWidth: 1, borderColor: colors.lineHi, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8, maxWidth: 340 },
  navArrow: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  navMid: { alignItems: "center", paddingHorizontal: 10, minWidth: 150, flexShrink: 1 },
  navMidTxt: { fontFamily: fonts.display, fontSize: 15 },
  navMidSub: { fontFamily: fonts.body, fontSize: 10.5, marginTop: 1 },
  dispRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  dispSize: { width: 52, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.lineHi, alignItems: "center", justifyContent: "center" },
  dispPreview: { flex: 1, textAlign: "center", fontFamily: fonts.body, color: colors.cream },
  dispOpt: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  dispOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  dispTxt: { fontFamily: fonts.bodyMed, fontSize: 13.5, color: colors.sage },
  chBook: { fontFamily: fonts.bodyMed, fontSize: 12, letterSpacing: 2.5, textTransform: "uppercase", color: colors.sand },
  chNum: { fontFamily: fonts.display, fontSize: 54, color: colors.cream, lineHeight: 62 },
  sizeRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  sizeBtn: { width: 38, height: 32, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  sizeTxt: { fontFamily: fonts.display, color: colors.sage },
  verseRow: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3, marginHorizontal: -6 },
  verseSel: { backgroundColor: "rgba(245,239,226,0.08)", borderBottomWidth: 1.5, borderBottomColor: colors.sand, borderStyle: "dashed" },
  verseFlash: { backgroundColor: "rgba(233,206,159,0.22)" },
  verse: { fontFamily: fonts.body, color: colors.cream, letterSpacing: 0.15 },
  vnum: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.sand },
  navRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginTop: 30 },
  navBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi, maxWidth: "48%" },
  navTxt: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand, flexShrink: 1 },
  actionBar: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.cardHi, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: colors.lineHi, paddingHorizontal: 18, paddingTop: 14 },
  actionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  actionRef: { fontFamily: fonts.display, fontSize: 17, color: colors.cream },
  swatches: { flexDirection: "row", gap: 12, marginTop: 14 },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.lineHi },
  swatchClear: { alignItems: "center", justifyContent: "center", backgroundColor: "transparent" },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, paddingBottom: 10 },
  action: { alignItems: "center", gap: 4, paddingVertical: 6, flex: 1 },
  actionTxt: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sage },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: { maxHeight: "82%", backgroundColor: colors.pine2, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: colors.lineHi, paddingHorizontal: 18, paddingTop: 16 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sheetTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.cream },
  seg: { flexDirection: "row", gap: 6, marginBottom: 12 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, alignItems: "center", paddingHorizontal: 6 },
  segOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  segTxt: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sage },
  bookRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  bookTxt: { fontFamily: fonts.body, fontSize: 16, color: colors.cream },
  bookMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 24 },
  cell: { width: 54, height: 46, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  cellWide: { width: 116 },
  cellOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  cellTxt: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineHi, paddingHorizontal: 14, marginBottom: 12 },
  searchInput: { flex: 1, color: colors.cream, fontFamily: fonts.body, fontSize: 16, paddingVertical: 12 },
  prog: { height: 3, backgroundColor: colors.line, borderRadius: 2, marginBottom: 10, overflow: "hidden" },
  progFill: { height: 3, backgroundColor: colors.sand },
  resultCount: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, marginVertical: 8, textAlign: "center" },
  result: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.card, marginBottom: 8 },
  resultRef: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand, marginBottom: 4 },
  resultTxt: { fontFamily: fonts.body, fontSize: 14, color: colors.cream, lineHeight: 20 },
  compareRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  compareId: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 1.5, color: colors.sand },
  compareName: { fontFamily: fonts.body, fontSize: 11.5, color: colors.sageDim, marginTop: 1 },
  compareText: { fontFamily: fonts.displayItalic, fontSize: 16, lineHeight: 24, color: colors.cream, marginTop: 8 },
  trNote: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, lineHeight: 19, marginTop: 16 },
  trHead: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.6, textTransform: "uppercase", color: colors.sand, marginBottom: 2 },
  lockCard: { flexDirection: "row", gap: 10, alignItems: "flex-start", alignSelf: "stretch", marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineHi },
  lockTitle: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.cream },
  lockText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.sage, marginTop: 4 },
  lockBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, alignSelf: "flex-start", marginTop: 10, paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.sand },
  lockBtnText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.onAccent },
  copyright: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 15, marginTop: 24, textAlign: "center", opacity: 0.8 },
  understand: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 14, paddingVertical: 11, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.sand },
  understandText: { fontFamily: fonts.bodyMed, fontSize: 14.5, color: colors.onAccent },
  understandSub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.onAccent, opacity: 0.75, marginLeft: "auto" },
  hintWrap: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingBottom: 10 },
  hint: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 18, backgroundColor: colors.sand, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  hintTitle: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.onAccent },
  hintSub: { fontFamily: fonts.body, fontSize: 12, color: colors.onAccent, opacity: 0.8, marginTop: 1 },
  insVerse: { fontFamily: fonts.displayItalic, fontSize: 15, lineHeight: 22, color: colors.cream, marginBottom: 12 },
  insAbout: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.sage, marginBottom: 10 },
  insCard: { padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  insOn: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase", color: colors.sand, marginBottom: 8 },
  insPara: { fontFamily: fonts.body, fontSize: 15, lineHeight: 23, color: colors.cream, marginBottom: 10 },
  insCredit: { fontFamily: fonts.body, fontSize: 11, color: colors.sageDim, textAlign: "center", marginTop: 14 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  chipTxt: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sage },
  xrefRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.card, marginBottom: 8 },
  linkBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.lineHi, alignItems: "center", justifyContent: "center" },
  linkBtnOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  linkNote: { fontFamily: fonts.displayItalic, fontSize: 13, color: colors.sand, marginBottom: 3 },
}));
