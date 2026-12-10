// Share to WhatsApp Status / Instagram / Facebook Stories as a real picture
// (a 9:16 PNG, 1080×1920), never a link. Three layouts:
//   kind "verse"      → a scripture
//   kind "devotional" → today's Dear Christlike (logo, title, verse, excerpt)
//   kind "study"      → a member's Bible study note (passage + what they learnt)
// and three looks (Sunrise photo, Night, Zion gold). Devotionals also get a
// "Full devotional" poster (the whole devotional, memory verse, confession,
// prayer point, Pastor Ayo, partner details) styled like the church's flyers.
// "Share image" opens the phone's share sheet so the person picks WhatsApp,
// Instagram, etc. Story images can't carry a tap-through link, so every card
// shows the app address and the poster a QR code: zion-tcog.web.app/app opens
// the store on phones and shows today's devotional for anyone without the app.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { View, Text, Pressable, Image, Share, Platform, StyleSheet, BackHandler, ActivityIndicator } from "react-native";
import { ScrollView } from "./core";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ImageSourcePropType, LayoutChangeEvent, StyleProp, TextStyle, ViewStyle } from "react-native";
import { fonts } from "../theme";
import type { GivingConfig } from "../config";

type GradientColors = readonly [string, string, ...string[]];
interface Look {
  id: "sunrise" | "night" | "gold";
  label: string;
  bg: ImageSourcePropType | null;
  shade: GradientColors;
  text: string;
  sub: string;
  accent: string;
  dark: boolean;
}
interface PosterLook {
  id: "poster";
  label: string;
  dark: boolean;
}
type AnyLook = Look | PosterLook;
export type StoryKind = "verse" | "devotional" | "study";

const LOOKS: Look[] = [
  { id: "sunrise", label: "Sunrise", bg: require("../../assets/vision/home-vision.jpg"), shade: ["rgba(7,17,12,0.15)", "rgba(7,17,12,0.55)", "rgba(7,17,12,0.94)"], text: "#F5EFE2", sub: "rgba(245,239,226,0.82)", accent: "#F2C77E", dark: true },
  { id: "night", label: "Night", bg: null, shade: ["#17342A", "#0C1912", "#050C08"], text: "#F5EFE2", sub: "rgba(245,239,226,0.78)", accent: "#E9CE9F", dark: true },
  { id: "gold", label: "Zion gold", bg: null, shade: ["#FBF0D6", "#EED39A", "#D6A65A"], text: "#1A2A21", sub: "rgba(26,42,33,0.78)", accent: "#5A3E12", dark: false },
];
const POSTER: PosterLook = { id: "poster", label: "Full devotional", dark: true };
const APP_LINK = "zion-tcog.web.app/app";
const P = {
  bg: require("../../assets/poster/bg.jpg"),
  parchment: require("../../assets/poster/parchment.png"),
  pastor: require("../../assets/poster/pastor-cutout.png"),
  qr: require("../../assets/poster/app-qr.png"),
  zion: require("../../assets/brand/logo-white.png"),
};
const LOGO_GOLD = require("../../assets/brand/dear-christlike-gold.png");
const LOGO_INK = require("../../assets/brand/dear-christlike-ink.png");
const MARK = require("../../assets/brand/zion-mark-sand.png");

const clip = (s: string | null | undefined, n: number): string => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
};
const fit = (len: number, sizes: readonly [number, number, number, number]): number => (len > 320 ? sizes[0] : len > 200 ? sizes[1] : len > 110 ? sizes[2] : sizes[3]);

export interface StoryShareProps {
  visible?: boolean;
  onClose?: () => void;
  kind?: StoryKind;
  text?: string;
  reference?: string;
  translation?: string;
  title?: string;
  date?: string;
  excerpt?: string;
  passage?: string;
  learnt?: string;
  name?: string;
  confession?: string;
  prayer?: string;
  giving?: GivingConfig | null;
}

type TStyle = StyleProp<TextStyle>;
type Measure = (text: string, width: number, style: TStyle) => Promise<number>;
interface MeasureJob { text: string; width: number; style: TStyle; resolve: (h: number) => void; id: string }
interface FitResult { fs: number; fits: boolean }
interface Piece { t: string; para: boolean }
interface Box { w: number; h: number; min: number; max: number }
interface Slide { text: string; fs: number; clip?: boolean }
interface PosterPlan {
  slides: Slide[];
  verse: FitResult & { text: string };
  confession: FitResult & { text: string };
  prayer: FitResult & { text: string };
}

// ── Real text measurement ────────────────────────────────────────────────────
// Guessing sizes from character counts left the poster half empty for short
// devotionals and unreadably small for long ones. Instead we lay the text out
// off-screen, read its real height, and pick the biggest size that fits.
function useMeasurer(): [Measure, ReactNode] {
  const [job, setJob] = useState<MeasureJob | null>(null);
  const queue = useRef<MeasureJob[]>([]);
  const busy = useRef(false);
  const next = useCallback(() => {
    if (busy.current || !queue.current.length) return;
    busy.current = true;
    setJob(queue.current[0]);
  }, []);
  const measure = useCallback<Measure>((text, width, style) => new Promise<number>((resolve) => {
    queue.current.push({ text, width, style, resolve, id: `${Date.now()}-${Math.random()}` });
    next();
  }), [next]);
  const onLayout = (e: LayoutChangeEvent) => {
    const j = queue.current.shift();
    busy.current = false;
    setJob(null);
    j?.resolve(e.nativeEvent.layout.height);
    setTimeout(next, 0);
  };
  const node = job ? (
    <View pointerEvents="none" style={{ position: "absolute", left: -5000, top: 0, width: job.width, opacity: 0 }}>
      <Text key={job.id} style={job.style} onLayout={onLayout}>{job.text}</Text>
    </View>
  ) : null;
  return [measure, node];
}

// Biggest font size (min…max) at which `text` fits a width×height box.
async function fitSize(measure: Measure, text: string, width: number, height: number, min: number, max: number, style: TStyle, lh = 1.32): Promise<FitResult> {
  const h = (fs: number) => measure(text, width, [style, { fontSize: fs, lineHeight: fs * lh }]);
  if ((await h(max)) <= height) return { fs: max, fits: true };
  if ((await h(min)) > height) return { fs: min, fits: false };
  let lo = min, hi = max;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    if ((await h(mid)) <= height) lo = mid; else hi = mid;
  }
  return { fs: Math.floor(lo * 10) / 10, fits: true };
}

// Split text into sentence pieces, remembering where paragraphs start.
function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  String(text || "").replace(/\r/g, "").split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean).forEach((para) => {
    const s = para.match(/[^.!?]+[.!?]+["”’')]*\s*|[^.!?]+$/g) || [para];
    s.forEach((x, i) => out.push({ t: x.trim(), para: i === 0 }));
  });
  return out;
}
const joinPieces = (ps: Piece[]): string => ps.reduce((acc, p, i) => acc + (i === 0 ? "" : p.para ? "\n\n" : " ") + p.t, "");

// The longest run of whole sentences (from the start) that fits the box.
async function takeFitting(measure: Measure, ps: Piece[], width: number, height: number, style: TStyle): Promise<{ head: Piece[]; rest: Piece[] }> {
  const fits = async (k: number) => (await measure(joinPieces(ps.slice(0, k)), width, style)) <= height;
  let lo = 0, hi = ps.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (await fits(mid)) lo = mid; else hi = mid - 1;
  }
  if (lo === 0 && ps.length) {
    // One very long sentence: break it between words instead.
    const words = ps[0].t.split(" ");
    let a = 1, b = words.length;
    while (a < b) {
      const mid = Math.ceil((a + b) / 2);
      if ((await measure(words.slice(0, mid).join(" "), width, style)) <= height) a = mid; else b = mid - 1;
    }
    return { head: [{ t: words.slice(0, a).join(" ") + "…", para: ps[0].para }], rest: [{ t: "…" + words.slice(a).join(" "), para: false }, ...ps.slice(1)] };
  }
  return { head: ps.slice(0, lo), rest: ps.slice(lo) };
}

// Poster boxes (in the 300×533 card's units). Body text never goes below
// ~7pt on the card (≈25px in the 1080×1920 picture); instead it carries on
// to extra story slides.
const BOX: Record<"body" | "more" | "verse" | "confession" | "prayer", Box> = {
  body: { w: 176, h: 240, min: 7, max: 13.5 },
  more: { w: 262, h: 330, min: 8.6, max: 12.5 },
  verse: { w: 70, h: 76, min: 4.6, max: 8.4 },
  confession: { w: 70, h: 118, min: 4.6, max: 8.4 },
  prayer: { w: 170, h: 48, min: 4.8, max: 8 },
};
const MAX_SLIDES = 4;

async function planPoster(measure: Measure, { text, reference, body, confession, prayer }: { text: string; reference: string; body: string; confession: string; prayer: string }): Promise<PosterPlan> {
  const bodyStyle = { fontFamily: fonts.bodyMed };
  const scrollStyle = { fontFamily: fonts.body };
  const sz = async (t: string, box: Box, style: TStyle, lh: number): Promise<FitResult> => (t ? fitSize(measure, t, box.w, box.h, box.min, box.max, style, lh) : { fs: box.min, fits: true });
  const verseText = `“${String(text || "").trim()}” — ${reference}`;
  const [v, c, p] = [await sz(verseText, BOX.verse, scrollStyle, 1.3), await sz(confession, BOX.confession, scrollStyle, 1.3), await sz(prayer, BOX.prayer, scrollStyle, 1.3)];

  const full = String(body || "").trim();
  const first = await fitSize(measure, full, BOX.body.w, BOX.body.h, BOX.body.min, BOX.body.max, bodyStyle);
  const slides: Slide[] = [];
  if (first.fits) {
    slides.push({ text: full, fs: first.fs });
  } else {
    // Fill slide 1 at the smallest readable size, then carry on.
    const fs1 = BOX.body.min;
    let { head, rest } = await takeFitting(measure, pieces(full), BOX.body.w, BOX.body.h, [bodyStyle, { fontSize: fs1, lineHeight: fs1 * 1.32 }]);
    slides.push({ text: joinPieces(head), fs: fs1 });
    // How many extra slides the rest needs at the smallest readable size…
    let n = 0, left = rest;
    const fsMin = BOX.more.min, moreStyle: TStyle = [bodyStyle, { fontSize: fsMin, lineHeight: fsMin * 1.4 }];
    while (left.length && n < MAX_SLIDES - 1) {
      n++;
      if ((await measure(joinPieces(left), BOX.more.w, moreStyle)) <= BOX.more.h) break;
      left = (await takeFitting(measure, left, BOX.more.w, BOX.more.h, moreStyle)).rest;
    }
    // …then share the text evenly between them, so no slide is half empty.
    const total = rest.reduce((a, p) => a + p.t.length, 0);
    let i = 0;
    for (let k = 0; k < n; k++) {
      const target = (total * (k + 1)) / n;
      let acc = rest.slice(0, i).reduce((a, p) => a + p.t.length, 0), j = i;
      while (j < rest.length && (k === n - 1 || acc + rest[j].t.length / 2 <= target)) { acc += rest[j].t.length; j++; }
      if (j === i && i < rest.length) j = i + 1;
      const t = joinPieces(rest.slice(i, j));
      const r = await fitSize(measure, t, BOX.more.w, BOX.more.h, BOX.more.min, BOX.more.max, bodyStyle, 1.4);
      slides.push({ text: t, fs: r.fs, clip: !r.fits });
      i = j;
    }
  }
  return {
    slides,
    verse: { text: verseText, ...v },
    confession: { text: confession, ...c },
    prayer: { text: prayer, ...p },
  };
}

export default function StoryShare({ visible, onClose, kind = "verse", text = "", reference = "", translation = "", title = "", date = "", excerpt = "", passage = "", learnt = "", name = "", confession = "", prayer = "", giving = null }: StoryShareProps) {
  const looks: AnyLook[] = kind === "devotional" ? [POSTER, ...LOOKS] : LOOKS;
  const [look, setLook] = useState<AnyLook>(looks[0]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const card = useRef(null);
  const [measure, measurer] = useMeasurer();
  const [plan, setPlan] = useState<PosterPlan | null>(null);
  const [slide, setSlide] = useState(0);
  const isPoster = look.id === "poster";

  // Lay the poster out from real text measurements (once per devotional).
  useEffect(() => {
    if (!visible || kind !== "devotional") return;
    let live = true;
    setPlan(null);
    setSlide(0);
    planPoster(measure, { text, reference, body: excerpt, confession, prayer }).then((p) => live && setPlan(p));
    return () => { live = false; };
  }, [visible, kind, text, reference, excerpt, confession, prayer, measure]);
  const slides = isPoster && plan ? plan.slides.length : 1;

  // Text version: laid out for reading in a WhatsApp chat or status
  // (*bold* headings, paragraphs kept, nothing cut off).
  const plain = kind === "devotional"
    ? [
        `*DEAR CHRISTLIKE* ✨`,
        date ? `_${date}_` : "",
        ``,
        `*${String(title || "").toUpperCase()}*`,
        ``,
        `📖 *Memory verse*`,
        `“${String(text || "").trim()}” — ${reference}`,
        ``,
        String(excerpt || "").replace(/\r/g, "").split(/\n+/).map((p) => p.trim()).filter(Boolean).join("\n\n"),
        confession ? `\n🗣️ *Daily confession*\n${confession.trim()}` : "",
        prayer ? `\n🙏 *Prayer point*\n${prayer.trim()}` : "",
        ``,
        `— Pastor Ayo Shobowale`,
        ``,
        `Read Dear Christlike daily on the Zion TCOG app: https://${APP_LINK}`,
      ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").replace(/\n{3,}/g, "\n\n")
    : kind === "study"
      ? `My Bible study: ${passage}\n\n${learnt}\n\nFrom my journal on the Zion TCOG app · https://${APP_LINK}`
      : `“${text}” — ${reference}${translation ? ` (${translation})` : ""}\n\nShared from the Zion TCOG app · https://${APP_LINK}`;

  // Text: the phone's share sheet. In a browser: Web Share if available,
  // otherwise copy to the clipboard and say so.
  const shareText = async () => {
    setNote("");
    try {
      if (Platform.OS === "web") {
        if (navigator.share) { await navigator.share({ text: plain }); return; }
        let ok = false;
        try { await navigator.clipboard.writeText(plain); ok = true; } catch {
          const ta = document.createElement("textarea");
          ta.value = plain; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          try { ok = document.execCommand("copy"); } catch { ok = false; }
          ta.remove();
        }
        setNote(ok ? "Copied — paste it into WhatsApp, Instagram or anywhere." : "Copy isn't allowed in this browser — open the app on your phone to share.");
        return;
      }
      await Share.share({ message: plain });
    } catch (e) {
      if (!/cancel|abort/i.test(String((e as { message?: unknown } | null | undefined)?.message || e))) setNote("Couldn't open sharing on this device.");
    }
  };

  // Image: capture the card as a 1080×1920 PNG and hand it to the share sheet
  // (WhatsApp Status, Instagram/Facebook Stories, Save image…). In a browser
  // the picture is shared via Web Share when possible, otherwise downloaded.
  // A long devotional becomes 2–4 story slides; each is its own picture.
  const showSlide = async (i: number) => {
    setSlide(i);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150))));
  };
  const shareImage = async () => {
    setNote("");
    setBusy(true);
    try {
      const { captureRef } = require("react-native-view-shot");
      if (Platform.OS === "web") {
        // Browsers can share several pictures at once (or download them).
        const files: File[] = [], uris: string[] = [];
        for (let i = 0; i < slides; i++) {
          if (slides > 1) await showSlide(i);
          const uri = await captureRef(card, { format: "png", width: 1080, height: 1920, result: "data-uri" });
          uris.push(uri);
          files.push(new File([await (await fetch(uri)).blob()], slides > 1 ? `zion-story-${i + 1}.png` : "zion-story.png", { type: "image/png" }));
        }
        if (slides > 1) await showSlide(0);
        if (navigator.canShare && navigator.canShare({ files })) {
          await navigator.share({ files });
        } else {
          uris.forEach((u, i) => { const a = document.createElement("a"); a.href = u; a.download = files[i].name; document.body.appendChild(a); a.click(); a.remove(); });
          setNote(slides > 1 ? `${slides} pictures downloaded — post them in order to your status or story.` : "Picture downloaded — post it to your status or story.");
        }
      } else {
        // Phones: one share sheet per slide, in order.
        const Sharing = require("expo-sharing");
        const uri = await captureRef(card, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share to your story", UTI: "public.png" });
        } else {
          await Share.share({ url: uri, message: plain });
        }
        if (slide < slides - 1) {
          setSlide(slide + 1);
          setNote(`Slide ${slide + 1} done. Now share slide ${slide + 2} of ${slides} so your story reads in order.`);
        } else if (slides > 1) {
          setNote("All slides ready. Post them in order: 1, 2…");
        }
      }
    } catch (e) {
      if (!/cancel|abort/i.test(String((e as { message?: unknown } | null | undefined)?.message || e))) {
        setNote("Couldn't make the picture here — sharing the text instead.");
        await shareText();
      }
    }
    setBusy(false);
  };

  // Android back button closes the share screen.
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { onClose?.(); return true; });
    return () => sub.remove();
  }, [visible, onClose]);

  const L = look;
  return (
    !visible ? null :
    <View style={st.layer}>
      <View style={{ flex: 1, backgroundColor: "#07110C" }}>
        {measurer}
        <SafeAreaView edges={["top"]} style={st.top}>
          <Pressable onPress={onClose} hitSlop={10} style={st.close} accessibilityLabel="Close">
            <MaterialCommunityIcons name="close" size={22} color="#F5EFE2" />
          </Pressable>
          <Text style={st.title}>Share to your story</Text>
          <View style={{ width: 40 }} />
        </SafeAreaView>

        <ScrollView contentContainerStyle={{ alignItems: "center", paddingBottom: 24 }}>
          {/* The 9:16 card that becomes the image */}
          <View style={st.frame}>
          <View ref={card} collapsable={false} style={st.card}>
            {L.id === "poster" ? (
              !plan ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#E9CE9F" /></View>
              ) : slide === 0 ? (
                <Poster title={title} plan={plan} date={date} giving={giving} />
              ) : (
                <PosterMore title={title} plan={plan} index={slide} date={date} giving={giving} />
              )
            ) : <>
            {L.bg ? <Image source={L.bg} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
            <LinearGradient colors={L.shade} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
            {!L.bg && <View style={[st.glow, { backgroundColor: L.dark ? "rgba(233,206,159,0.10)" : "rgba(255,255,255,0.35)" }]} />}

            {/* Header */}
            <View style={st.cardTop}>
              {kind === "devotional" ? (
                <Image source={L.dark ? LOGO_GOLD : LOGO_INK} style={{ width: 190, height: 89 }} resizeMode="contain" />
              ) : (
                <>
                  <Image source={MARK} style={{ width: 30, height: 28, tintColor: L.dark ? undefined : L.accent }} resizeMode="contain" />
                  <Text style={[st.kicker, { color: L.accent }]}>{kind === "study" ? (name ? `${name.toUpperCase()}'S BIBLE STUDY` : "MY BIBLE STUDY") : "WORD FOR TODAY"}</Text>
                </>
              )}
              {!!date && <Text style={[st.date, { color: L.sub }]}>{date}</Text>}
            </View>

            {/* Body */}
            <View style={st.cardBody}>
              {kind === "devotional" ? (
                <>
                  <Text style={[st.devTitle, { color: L.text }]} numberOfLines={3}>{title}</Text>
                  <View style={[st.rule, { backgroundColor: L.accent }]} />
                  <Text style={[st.devVerse, { color: L.text }]} numberOfLines={5}>“{clip(text, 200)}”</Text>
                  <Text style={[st.ref, { color: L.accent }]}>{reference}</Text>
                  {!!excerpt && <Text style={[st.excerpt, { color: L.sub }]} numberOfLines={5}>{clip(excerpt, 230)}</Text>}
                </>
              ) : kind === "study" ? (
                <>
                  <Text style={[st.passage, { color: L.text }]} numberOfLines={2}>{passage}</Text>
                  <View style={[st.rule, { backgroundColor: L.accent }]} />
                  <Text style={[st.label, { color: L.accent }]}>WHAT GOD SHOWED ME</Text>
                  {(() => { const t = clip(learnt, 420); const sz = fit(t.length, [15, 17, 20, 23]); return (
                    <Text style={[st.learnt, { color: L.text, fontSize: sz, lineHeight: Math.round(sz * 1.4) }]}>{t}</Text>
                  ); })()}
                </>
              ) : (
                <>
                  <Text style={[st.quote, { color: L.accent }]}>“</Text>
                  {(() => { const sz = fit(text.length, [17, 20, 24, 28]); return (
                    <Text style={[st.verse, { color: L.text, fontSize: sz, lineHeight: Math.round(sz * 1.35) }]}>{text}</Text>
                  ); })()}
                  <View style={[st.rule, { backgroundColor: L.accent }]} />
                  <Text style={[st.ref, { color: L.accent }]}>{reference}{translation ? `  ·  ${translation}` : ""}</Text>
                </>
              )}
            </View>

            {/* Footer */}
            <View style={st.cardFoot}>
              <View style={[st.footLine, { backgroundColor: L.accent }]} />
              <Text style={[st.brand, { color: L.text }]}>ZION · THE CITY OF GOD</Text>
              <Text style={[st.site, { color: L.sub }]}>{kind === "devotional" ? "Read it in full on the Zion TCOG app" : "Till all men see and know Jesus"}</Text>
              <Text style={[st.appLink, { color: L.accent }]}>Get the app · {APP_LINK}</Text>
            </View>
            </>}
          </View>
          </View>

          {slides > 1 && (
            <View style={st.slides}>
              {Array.from({ length: slides }, (_, i) => (
                <Pressable key={i} onPress={() => setSlide(i)} style={[st.slideBtn, slide === i && st.slideOn]} accessibilityLabel={`Slide ${i + 1}`}>
                  <Text style={[st.slideText, slide === i && { color: "#07110C" }]}>{i + 1}</Text>
                </Pressable>
              ))}
              <Text style={st.slideHint}>This devotional is long, so it's {slides} story slides</Text>
            </View>
          )}
          <View style={st.looks}>
            {looks.map((l) => (
              <Pressable key={l.id} onPress={() => { setLook(l); setSlide(0); }} style={[st.lookBtn, look.id === l.id && st.lookOn]}>
                <Text style={[st.lookText, look.id === l.id && { color: "#07110C" }]}>{l.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.hint}>Shares as a picture for WhatsApp Status, Instagram & Facebook Stories. Pictures in stories can't be tapped, so the card shows where to get the app.</Text>
        </ScrollView>
        {!!note && <Text style={[st.note, { marginBottom: 8 }]}>{note}</Text>}

        <SafeAreaView edges={["bottom"]} style={st.actions}>
          <Pressable onPress={shareImage} disabled={busy} style={[st.primary, busy && { opacity: 0.6 }]}>
            <MaterialCommunityIcons name="image-outline" size={18} color="#07110C" />
            <Text style={st.primaryText}>{busy ? "Preparing…" : slides > 1 && Platform.OS !== "web" ? `Share slide ${slide + 1} of ${slides}` : slides > 1 ? `Share ${slides} images` : "Share image"}</Text>
          </Pressable>
          <Pressable onPress={shareText} style={st.secondary}>
            <MaterialCommunityIcons name="text" size={18} color="#F5EFE2" />
            <Text style={st.secondaryText}>Share text</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    </View>
  );
}

// ── "Full devotional" poster (styled after Zion's Dear Christlike flyers) ──
function Scroll({ style, label, children }: { style?: StyleProp<ViewStyle>; label: string; children?: ReactNode }) {
  return (
    <View style={[{ position: "absolute", shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }, style]}>
      <Image source={P.parchment} style={StyleSheet.absoluteFill} resizeMode="stretch" />
      <View style={{ paddingHorizontal: 11, paddingTop: 12, paddingBottom: 8 }}>
        <Text style={pt.scrollLabel}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

function PosterHead({ date }: { date?: string }) {
  const [weekday, ...rest] = String(date || "").split(" ");
  const year = new Date().getFullYear();
  return (
    <>
      <Image source={P.bg} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <Image source={P.zion} style={{ position: "absolute", left: 14, top: 30, width: 58, height: 13.4 }} resizeMode="contain" />
      <View style={pt.seal}>
        <Image source={LOGO_GOLD} style={{ width: 104, height: 49 }} resizeMode="contain" />
      </View>
      <View style={{ position: "absolute", right: 14, top: 22, alignItems: "flex-end" }}>
        <Text style={pt.weekday}>{(weekday || "").toUpperCase()}</Text>
        <Text style={pt.date}>{rest.join(" ")}{rest.length ? `, ${year}` : ""}</Text>
      </View>
      <LinearGradient colors={["rgba(233,196,74,0)", "#E9C44A", "rgba(233,196,74,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 10, right: 10, top: 80, height: 1 }} />
    </>
  );
}

function PosterFoot({ giving }: { giving?: GivingConfig | null }) {
  return (
    <View style={pt.foot}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
        <Image source={P.qr} style={{ width: 30, height: 30, borderRadius: 3 }} />
        <View>
          <Text style={pt.footSmall}>READ IT DAILY IN THE APP</Text>
          <Text style={pt.footLink}>{APP_LINK}</Text>
        </View>
      </View>
      {giving?.accountNumber ? (
        <View style={{ alignItems: "center" }}>
          <Text style={pt.partner}>PARTNER WITH US</Text>
          <Text style={pt.acct}>{giving.accountNumber} <Text style={pt.bank}>· {giving.bank}</Text></Text>
          <Text style={pt.acctName}>{giving.accountName}</Text>
        </View>
      ) : null}
    </View>
  );
}

const lh = (fs: number, r = 1.32) => ({ fontSize: fs, lineHeight: fs * r });

// Slide 1: the flyer. Every text box uses the size measured in planPoster.
function Poster({ title, plan, date, giving }: { title?: string; plan: PosterPlan; date?: string; giving?: GivingConfig | null }) {
  const s0 = plan.slides[0];
  const many = plan.slides.length > 1;
  return (
    <>
      <PosterHead date={date} />
      <Text style={pt.kicker}>DEVOTIONAL</Text>
      <Text style={pt.title} numberOfLines={2}>{String(title || "").toUpperCase()}</Text>

      {/* body */}
      <View style={{ position: "absolute", left: 8, top: 122, width: BOX.body.w + 12, height: BOX.body.h + 26, borderRadius: 8, backgroundColor: "rgba(4,30,14,0.62)" }} />
      <View style={{ position: "absolute", left: 14, top: 128, width: BOX.body.w, height: BOX.body.h, overflow: "hidden", justifyContent: many ? "flex-start" : "center" }}>
        <Text style={[pt.body, lh(s0.fs)]}>{s0.text}</Text>
      </View>
      <Text style={pt.more}>{many ? `CONTINUED ON THE NEXT SLIDE  →` : "Read Dear Christlike daily in the Zion app →"}</Text>

      {/* right column */}
      <Scroll style={{ left: 198, top: 120, width: 92, height: 106 }} label="Memory Verse">
        <Text style={[pt.scrollText, lh(plan.verse.fs, 1.3)]} numberOfLines={plan.verse.fits ? undefined : Math.floor(BOX.verse.h / (plan.verse.fs * 1.3))}>{plan.verse.text}</Text>
      </Scroll>
      {!!plan.confession.text && (
        <Scroll style={{ left: 198, top: 234, width: 92, height: 152 }} label="Daily Confession">
          <Text style={[pt.scrollText, lh(plan.confession.fs, 1.3)]} numberOfLines={plan.confession.fits ? undefined : Math.floor(BOX.confession.h / (plan.confession.fs * 1.3))}>{plan.confession.text}</Text>
        </Scroll>
      )}

      {/* prayer point */}
      {!!plan.prayer.text && (
        <Scroll style={{ left: 10, top: 396, width: 192, height: 78 }} label="Prayer Point">
          <Text style={[pt.scrollText, lh(plan.prayer.fs, 1.3)]} numberOfLines={plan.prayer.fits ? undefined : Math.floor(BOX.prayer.h / (plan.prayer.fs * 1.3))}>{plan.prayer.text}</Text>
        </Scroll>
      )}

      {/* Pastor Ayo — cut-out portrait with a soft gold glow, like the flyers */}
      <View style={pt.glow} />
      <Image source={P.pastor} style={pt.pastor} resizeMode="contain" />
      <View style={pt.plate}><Text style={pt.plateText}>Pastor Ayo Shobowale</Text></View>
      <PosterFoot giving={giving} />
    </>
  );
}

// Slides 2+: the rest of a long devotional in big, easy-to-read type.
function PosterMore({ title, plan, index, date, giving }: { title?: string; plan: PosterPlan; index: number; date?: string; giving?: GivingConfig | null }) {
  const sl = plan.slides[index];
  const last = index === plan.slides.length - 1;
  return (
    <>
      <PosterHead date={date} />
      <Text style={pt.kicker}>DEVOTIONAL · CONTINUED</Text>
      <Text style={pt.title} numberOfLines={2}>{String(title || "").toUpperCase()}</Text>
      <View style={pt.pageChip}><Text style={pt.pageChipText}>{index + 1} / {plan.slides.length}</Text></View>
      <View style={{ position: "absolute", left: 10, top: 122, width: 280, height: 356, borderRadius: 10, backgroundColor: "rgba(4,30,14,0.66)" }} />
      <View style={{ position: "absolute", left: 19, top: 132, width: BOX.more.w, height: BOX.more.h, overflow: "hidden", justifyContent: "center" }}>
        <Text style={[pt.body, lh(sl.fs, 1.4)]} numberOfLines={sl.clip ? Math.floor(BOX.more.h / (sl.fs * 1.4)) : undefined}>{sl.text}</Text>
      </View>
      <Text style={pt.moreRight}>{last ? "— PASTOR AYO SHOBOWALE" : "CONTINUED ON THE NEXT SLIDE  →"}</Text>
      <PosterFoot giving={giving} />
    </>
  );
}

// The "Share to your status / story" button used on the devotional, Bible study
// and Bible screens: WhatsApp, Instagram and Facebook marks so people know where it goes.
export interface ShareStoryButtonProps {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}
export function ShareStoryButton({ onPress, style, compact }: ShareStoryButtonProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [sb.btn, pressed && { opacity: 0.85 }, style]} accessibilityLabel="Share to your status or story">
      <View style={sb.icons}>
        <View style={[sb.dot, { backgroundColor: "#25D366" }]}><MaterialCommunityIcons name="whatsapp" size={14} color="#fff" /></View>
        <View style={[sb.dot, { backgroundColor: "#E1306C", marginLeft: -6 }]}><MaterialCommunityIcons name="instagram" size={14} color="#fff" /></View>
        <View style={[sb.dot, { backgroundColor: "#1877F2", marginLeft: -6 }]}><MaterialCommunityIcons name="facebook" size={14} color="#fff" /></View>
      </View>
      <Text style={sb.text}>{compact ? "Share" : "Share to your status / story"}</Text>
    </Pressable>
  );
}

const sb = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 100, paddingVertical: 13, paddingHorizontal: 18, borderWidth: 1, borderColor: "rgba(233,206,159,0.4)", backgroundColor: "rgba(233,206,159,0.08)" },
  icons: { flexDirection: "row", alignItems: "center" },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "rgba(7,17,12,0.6)" },
  text: { fontFamily: fonts.bodyMed, fontSize: 14.5, color: "#E9CE9F" },
});

const pt = StyleSheet.create({
  seal: { position: "absolute", top: 10, left: 98, width: 104, height: 64, alignItems: "center", justifyContent: "center" },
  weekday: { fontFamily: fonts.bodyMed, fontSize: 7.5, letterSpacing: 1.6, color: "#E9C44A" },
  date: { fontFamily: fonts.bodyBold, fontSize: 8.6, color: "#FFFFFF", marginTop: 2 },
  kicker: { position: "absolute", left: 14, top: 88, fontFamily: fonts.bodyBold, fontSize: 5.6, letterSpacing: 2.2, color: "#FFFFFF" },
  title: { position: "absolute", left: 14, right: 14, top: 97, fontFamily: fonts.display, fontSize: 11.5, lineHeight: 13, color: "#F2C94C", textShadowColor: "rgba(0,0,0,0.45)", textShadowRadius: 4 },
  body: { fontFamily: fonts.bodyMed, color: "#FFFFFF", textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 3 },
  more: { position: "absolute", left: 14, top: 373, fontFamily: fonts.bodyBold, fontSize: 5.6, letterSpacing: 0.6, color: "#E9C44A" },
  moreRight: { position: "absolute", right: 20, top: 465, fontFamily: fonts.bodyBold, fontSize: 6, letterSpacing: 1, color: "#E9C44A" },
  pageChip: { position: "absolute", right: 14, top: 84, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, backgroundColor: "rgba(233,196,74,0.9)" },
  pageChipText: { fontFamily: fonts.bodyBold, fontSize: 7, color: "#0B2A18" },
  scrollLabel: { fontFamily: fonts.bodyBold, fontSize: 6.4, color: "#2A2410", marginBottom: 3 },
  scrollText: { fontFamily: fonts.body, color: "#2A2410" },
  glow: { position: "absolute", right: 2, top: 384, width: 104, height: 104, borderRadius: 52, backgroundColor: "rgba(233,196,74,0.28)" },
  pastor: { position: "absolute", right: -6, top: 380, width: 116, height: 106 },
  plate: { position: "absolute", right: 8, top: 470, width: 96, backgroundColor: "#0E2F7A", paddingVertical: 3.5, borderRadius: 2, borderTopWidth: 1, borderTopColor: "#E9C44A" },
  plateText: { fontFamily: fonts.bodyBold, fontSize: 6, letterSpacing: 0.6, color: "#FFFFFF", textAlign: "center" },
  foot: { position: "absolute", left: 10, right: 10, bottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(4,20,10,0.55)", borderRadius: 6, padding: 5 },
  footSmall: { fontFamily: fonts.bodyBold, fontSize: 4.8, letterSpacing: 1, color: "#E9C44A" },
  footLink: { fontFamily: fonts.bodyMed, fontSize: 6.4, color: "#FFFFFF", marginTop: 1 },
  partner: { fontFamily: fonts.bodyBold, fontSize: 4.8, letterSpacing: 1.2, color: "#0B2A18", backgroundColor: "#FFFFFF", paddingHorizontal: 5, paddingVertical: 1 },
  acct: { fontFamily: fonts.display, fontSize: 9.5, color: "#FFFFFF", marginTop: 2 },
  bank: { fontFamily: fonts.bodyMed, fontSize: 7, color: "#E9C44A" },
  acctName: { fontFamily: fonts.bodyMed, fontSize: 4.8, letterSpacing: 0.8, color: "#FFFFFF" },
});

// Back-compat: the Bible screen imports VerseStory.
export type VerseStoryProps = Omit<StoryShareProps, "kind">;
export function VerseStory(props: VerseStoryProps) {
  return <StoryShare kind="verse" {...props} />;
}

const st = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, elevation: 1000 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 10 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.display, fontSize: 18, color: "#F5EFE2" },
  frame: { width: 300, height: 533, borderRadius: 22, overflow: "hidden", marginTop: 8 },
  card: { width: 300, height: 533, overflow: "hidden", backgroundColor: "#0C1912", justifyContent: "space-between" },
  glow: { position: "absolute", width: 420, height: 420, borderRadius: 210, top: -170, left: -60 },
  cardTop: { alignItems: "center", paddingTop: 28, paddingHorizontal: 20 },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 2.4, marginTop: 10 },
  date: { fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 1.6, marginTop: 6, textTransform: "uppercase" },
  cardBody: { paddingHorizontal: 26 },
  quote: { fontFamily: fonts.display, fontSize: 64, lineHeight: 64, marginBottom: -14 },
  verse: { fontFamily: fonts.displayItalic },
  devTitle: { fontFamily: fonts.display, fontSize: 25, lineHeight: 29 },
  devVerse: { fontFamily: fonts.displayItalic, fontSize: 16, lineHeight: 22 },
  excerpt: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, marginTop: 14 },
  passage: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32 },
  label: { fontFamily: fonts.bodyBold, fontSize: 9.5, letterSpacing: 2, marginBottom: 8 },
  learnt: { fontFamily: fonts.displayItalic },
  rule: { width: 40, height: 2, borderRadius: 1, marginTop: 14, marginBottom: 12 },
  ref: { fontFamily: fonts.bodyMed, fontSize: 13, letterSpacing: 0.5, marginTop: 8 },
  cardFoot: { alignItems: "center", paddingBottom: 24 },
  footLine: { width: 24, height: 1.5, borderRadius: 1, marginBottom: 10, opacity: 0.8 },
  brand: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 3, opacity: 0.9 },
  site: { fontFamily: fonts.displayItalic, fontSize: 11.5, marginTop: 4 },
  appLink: { fontFamily: fonts.bodyMed, fontSize: 9.5, letterSpacing: 0.4, marginTop: 6, opacity: 0.95 },
  looks: { flexDirection: "row", gap: 8, marginTop: 18 },
  slides: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 14, paddingHorizontal: 20 },
  slideBtn: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: "rgba(233,206,159,0.45)", alignItems: "center", justifyContent: "center" },
  slideOn: { backgroundColor: "#E9CE9F", borderColor: "#E9CE9F" },
  slideText: { fontFamily: fonts.bodyBold, fontSize: 13, color: "#F5EFE2" },
  slideHint: { width: "100%", textAlign: "center", fontFamily: fonts.body, fontSize: 12, color: "rgba(245,239,226,0.65)", marginTop: 4 },
  lookBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 100, borderWidth: 1, borderColor: "rgba(233,206,159,0.35)" },
  lookOn: { backgroundColor: "#E9CE9F", borderColor: "#E9CE9F" },
  lookText: { fontFamily: fonts.bodyMed, fontSize: 13, color: "#F5EFE2" },
  hint: { fontFamily: fonts.body, fontSize: 12, color: "rgba(245,239,226,0.6)", marginTop: 12, textAlign: "center", paddingHorizontal: 30 },
  note: { fontFamily: fonts.body, fontSize: 12.5, color: "#E9CE9F", marginTop: 8, textAlign: "center", paddingHorizontal: 30 },
  actions: { flexDirection: "row", gap: 10, paddingHorizontal: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(233,206,159,0.15)" },
  primary: { flex: 1.3, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: "#E9CE9F", borderRadius: 100, paddingVertical: 14, marginBottom: 10 },
  primaryText: { fontFamily: fonts.bodyMed, fontSize: 15, color: "#07110C" },
  secondary: { flex: 1, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", borderRadius: 100, paddingVertical: 14, borderWidth: 1, borderColor: "rgba(233,206,159,0.35)", marginBottom: 10 },
  secondaryText: { fontFamily: fonts.bodyMed, fontSize: 15, color: "#F5EFE2" },
});
