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
import {
  BOOKS, TRANSLATIONS, HIGHLIGHTS, bookById, verseKey, refLabel, getChapter, nextChapter, prevChapter, getChapterIn, compareVerses,
  parseReference, searchBible, getBibleState, updateBibleState, syncBibleState,
} from "../src/lib/bible";
import type { BibleBook, ChapterRef, CompareRow, LocalBibleState, SearchHit, Testament } from "../src/lib/bible";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
// readTheme is stored alongside the Bible state but not declared on LocalBibleState.
type ReaderState = LocalBibleState & { readTheme?: "night" | "paper" };
type SheetName = "books" | "search" | "marks" | "translation";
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
  useEffect(() => {
    if (!pos) return;
    let live = true;
    if (tr === "KJV") { setVerses(getChapter(pos.b, pos.c)); setTrNote(""); return; }
    getChapterIn(tr, pos.b, pos.c).then((r) => {
      if (!live) return;
      setVerses(r.verses);
      setTrNote(r.fallback ? `${tr} couldn't load (offline?) — showing KJV.` : "");
    });
    return () => { live = false; };
  }, [pos, tr]);
  const [story, setStory] = useState<{ text: string; reference: string; translation: string } | null>(null);
  const [compare, setCompare] = useState<CompareData | null>(null);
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
  const toggleTheme = async () => setState(await updateBibleState({ readTheme: paper ? "night" : "paper" } as Partial<ReaderState>));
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
        <Pressable onPress={toggleTheme} style={styles.iconBtn} hitSlop={6} accessibilityLabel={paper ? "Night reading" : "Paper reading"}>
          <MaterialCommunityIcons name={paper ? "weather-night" : "white-balance-sunny"} size={20} color={P.icon} />
        </Pressable>
        <Pressable onPress={() => setSheet("search")} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Search the Bible">
          <MaterialCommunityIcons name="magnify" size={22} color={P.icon} />
        </Pressable>
        <Pressable onPress={() => setSheet("marks")} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Bookmarks and highlights">
          <MaterialCommunityIcons name="bookmark-multiple-outline" size={21} color={P.icon} />
        </Pressable>
      </SafeAreaView>

      <FlatList
        ref={listRef}
        data={verses}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 140 }}
        onScrollToIndexFailed={(e) => setTimeout(() => listRef.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: true }), 100)}
        ListHeaderComponent={
          <View style={styles.chHead}>
            <Text style={[styles.chBook, paper && { color: accents.emberDeep }]}>{book!.name}</Text>
            <Text style={[styles.chNum, { color: P.text }]}>{pos.c}</Text>
            {!!trNote && <Text style={[styles.bookMeta, { marginBottom: 6 }]}>{trNote}</Text>}
            <View style={styles.sizeRow}>
              <Pressable onPress={() => size(-1)} style={styles.sizeBtn} accessibilityLabel="Smaller text"><Text style={[styles.sizeTxt, { fontSize: 13 }]}>A</Text></Pressable>
              <Pressable onPress={() => size(1)} style={styles.sizeBtn} accessibilityLabel="Larger text"><Text style={[styles.sizeTxt, { fontSize: 18 }]}>A</Text></Pressable>
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const v = index + 1;
          const k = verseKey(pos.b, pos.c, v);
          const hl = HIGHLIGHTS.find((h) => h.id === state.highlights[k]);
          const isSel = selected.includes(v);
          return (
            <Pressable onPress={() => toggleVerse(v)} style={[styles.verseRow, hl && { backgroundColor: hl.color }, isSel && styles.verseSel, flash === v && styles.verseFlash]}>
              <Text style={[styles.verse, { fontSize, lineHeight: Math.round(fontSize * 1.6), color: P.text }]}>
                <Text style={[styles.vnum, { color: P.num }]}>{v}{state.bookmarks[k] ? " 🔖" : ""}  </Text>
                {item}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View style={styles.navRow}>
            {prev ? (
              <Pressable onPress={() => go(prev.b, prev.c)} style={styles.navBtn}>
                <MaterialCommunityIcons name="chevron-left" size={18} color={colors.sand} />
                <Text style={[styles.navTxt, paper && { color: accents.emberDeep }]} numberOfLines={1}>{bookById(prev.b)!.name} {prev.c}</Text>
              </Pressable>
            ) : <View />}
            {next ? (
              <Pressable onPress={() => go(next.b, next.c)} style={styles.navBtn}>
                <Text style={[styles.navTxt, paper && { color: accents.emberDeep }]} numberOfLines={1}>{bookById(next.b)!.name} {next.c}</Text>
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.sand} />
              </Pressable>
            ) : <View />}
          </View>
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
          <View style={styles.actions}>
            <Action icon={firstSelBookmarked ? "bookmark" : "bookmark-outline"} label={firstSelBookmarked ? "Saved" : "Bookmark"} onPress={toggleBookmark} />
            <Action icon="content-copy" label="Copy" onPress={copy} />
            <Action icon={Platform.OS === "ios" ? "export-variant" : "share-variant"} label="Share" onPress={share} />
            <Action icon="compare-horizontal" label="Compare" onPress={openCompare} />
            <Action icon="notebook-edit-outline" label="Study this" onPress={study} />
          </View>
        </SafeAreaView>
      )}

      <BooksSheet visible={sheet === "books"} current={pos} onClose={() => setSheet(null)} onPick={(b: number, c: number) => { setSheet(null); go(b, c); }} />
      <SearchSheet visible={sheet === "search"} current={pos} onClose={() => setSheet(null)} onPick={(b, c, v) => { setSheet(null); go(b, c, v); }} />
      <MarksSheet visible={sheet === "marks"} state={state} onClose={() => setSheet(null)} onPick={(b, c, v) => { setSheet(null); go(b, c, v); }} />
      <TranslationSheet visible={sheet === "translation"} current={tr} onClose={() => setSheet(null)} onPick={async (id: string) => { setSheet(null); setState(await updateBibleState({ translation: id })); }} />
      <CompareSheet data={compare} onClose={() => setCompare(null)} />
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

function TranslationSheet({ visible, current, onClose, onPick }: { visible: boolean; current: string; onClose: () => void; onPick: (id: string) => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Translation">
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {TRANSLATIONS.map((t) => (
          <Pressable key={t.id} disabled={!t.available} onPress={() => onPick(t.id)} style={[styles.bookRow, !t.available && { opacity: 0.5 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bookTxt, t.id === current && { color: colors.sand }]}>{t.id} · {t.name}</Text>
              <Text style={styles.bookMeta}>{t.available ? (t.bundled ? "Built in · works offline" : t.note) : "Needs a publisher licence"}</Text>
            </View>
            {t.id === current && <MaterialCommunityIcons name="check" size={20} color={colors.sand} />}
          </Pressable>
        ))}
        <Text style={styles.trNote}>
          KJV, BSB, NHEB and ASV are free to use. Other translations open the first time you read each book, then work offline.
          NKJV, ESV, NIV, NLT and NASB are owned by their publishers and appear here once Zion's licence is in place.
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
  chHead: { alignItems: "center", paddingTop: 26, paddingBottom: 16 },
  chBook: { fontFamily: fonts.bodyMed, fontSize: 12, letterSpacing: 2.5, textTransform: "uppercase", color: colors.sand },
  chNum: { fontFamily: fonts.display, fontSize: 54, color: colors.cream, lineHeight: 62 },
  sizeRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  sizeBtn: { width: 38, height: 32, borderRadius: 10, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  sizeTxt: { fontFamily: fonts.display, color: colors.sage },
  verseRow: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3, marginHorizontal: -6 },
  verseSel: { backgroundColor: "rgba(245,239,226,0.08)", borderBottomWidth: 1.5, borderBottomColor: colors.sand, borderStyle: "dashed" },
  verseFlash: { backgroundColor: "rgba(233,206,159,0.22)" },
  verse: { fontFamily: fonts.body, color: colors.cream },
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
}));
