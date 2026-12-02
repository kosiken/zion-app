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
import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, Image, Share, Platform, StyleSheet, BackHandler } from "react-native";
import { ScrollView } from "./core";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ImageSourcePropType, StyleProp, ViewStyle } from "react-native";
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
export default function StoryShare({ visible, onClose, kind = "verse", text = "", reference = "", translation = "", title = "", date = "", excerpt = "", passage = "", learnt = "", name = "", confession = "", prayer = "", giving = null }: StoryShareProps) {
  const looks: AnyLook[] = kind === "devotional" ? [POSTER, ...LOOKS] : LOOKS;
  const [look, setLook] = useState<AnyLook>(looks[0]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const card = useRef<React.ComponentRef<typeof View>>(null);

  const plain = kind === "devotional"
    ? `Dear Christlike — ${title}\n\n“${text}” — ${reference}\n\n${clip(excerpt, 400)}\n\nRead it in full on the Zion TCOG app: https://${APP_LINK}`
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
  const shareImage = async () => {
    setNote("");
    setBusy(true);
    try {
      const { captureRef } = require("react-native-view-shot");
      if (Platform.OS === "web") {
        const uri = await captureRef(card, { format: "png", width: 1080, height: 1920, result: "data-uri" });
        const blob = await (await fetch(uri)).blob();
        const file = new File([blob], "zion-story.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file] });
        } else {
          const a = document.createElement("a");
          a.href = uri; a.download = "zion-story.png"; document.body.appendChild(a); a.click(); a.remove();
          setNote("Picture downloaded — post it to your status or story.");
        }
      } else {
        const Sharing = require("expo-sharing");
        const uri = await captureRef(card, { format: "png", quality: 1, width: 1080, height: 1920, result: "tmpfile" });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share to your story", UTI: "public.png" });
        } else {
          await Share.share({ url: uri, message: plain });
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
              <Poster title={title} text={text} reference={reference} body={excerpt} confession={confession} prayer={prayer} date={date} giving={giving} />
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

          <View style={st.looks}>
            {looks.map((l) => (
              <Pressable key={l.id} onPress={() => setLook(l)} style={[st.lookBtn, look.id === l.id && st.lookOn]}>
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
            <Text style={st.primaryText}>{busy ? "Preparing…" : "Share image"}</Text>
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
const keepClip = (s: string | null | undefined, n: number): string => {
  const t = String(s || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
};
// Font size that fills a w×h box with n characters (≈0.62·fs² per character).
const fill = (n: number, w: number, h: number, min: number, max: number): number => Math.max(min, Math.min(max, Math.sqrt((w * h) / (0.86 * Math.max(1, n)))));

interface ScrollProps {
  style?: StyleProp<ViewStyle>;
  label: string;
  children?: React.ReactNode;
}
function Scroll({ style, label, children }: ScrollProps) {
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

interface PosterProps {
  title: string;
  text: string;
  reference: string;
  body: string;
  confession: string;
  prayer: string;
  date: string;
  giving: GivingConfig | null;
}
function Poster({ title, text, reference, body, confession, prayer, date, giving }: PosterProps) {
  const [weekday, ...rest] = String(date || "").split(" ");
  const year = new Date().getFullYear();
  const BODY_W = 176, BODY_H = 254;
  const minFs = 4.7;
  const cap = Math.floor((BODY_W * BODY_H) / (0.9 * minFs * minFs)) - 60;
  const b = keepClip(body, cap);
  const fs = fill(b.length, BODY_W, BODY_H - 12, minFs, 8);
  const lines = Math.floor((BODY_H - 12) / (fs * 1.32));
  const vfs = fill((text + reference).length, 70, 70, 4.4, 7);
  const cfs = fill(String(confession).length, 70, 112, 4.4, 7.2);
  const pfs = fill(String(prayer).length, 170, 44, 4.4, 7);
  return (
    <>
      <Image source={P.bg} style={StyleSheet.absoluteFill} resizeMode="cover" />
      {/* header */}
      <Image source={P.zion} style={{ position: "absolute", left: 14, top: 30, width: 58, height: 13.4 }} resizeMode="contain" />
      <View style={pt.seal}>
        <Image source={LOGO_GOLD} style={{ width: 104, height: 49 }} resizeMode="contain" />
      </View>
      <View style={{ position: "absolute", right: 14, top: 22, alignItems: "flex-end" }}>
        <Text style={pt.weekday}>{(weekday || "").toUpperCase()}</Text>
        <Text style={pt.date}>{rest.join(" ")}{rest.length ? `, ${year}` : ""}</Text>
      </View>
      <LinearGradient colors={["rgba(233,196,74,0)", "#E9C44A", "rgba(233,196,74,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 10, right: 10, top: 80, height: 1 }} />
      <Text style={pt.kicker}>DEVOTIONAL</Text>
      <Text style={pt.title} numberOfLines={2}>{String(title || "").toUpperCase()}</Text>

      {/* body */}
      <View style={{ position: "absolute", left: 8, top: 122, width: BODY_W + 12, height: BODY_H + 12, borderRadius: 8, backgroundColor: "rgba(4,30,14,0.62)" }} />
      <View style={{ position: "absolute", left: 14, top: 128, width: BODY_W, height: BODY_H, overflow: "hidden" }}>
        <Text style={[pt.body, { fontSize: fs, lineHeight: fs * 1.32 }]} numberOfLines={lines} ellipsizeMode="tail">{b}</Text>
      </View>
      <Text style={pt.more}>Read the full devotional in the Zion app →</Text>

      {/* right column */}
      <Scroll style={{ left: 198, top: 120, width: 92, height: 106 }} label="Memory Verse">
        <Text style={[pt.scrollText, { fontSize: vfs, lineHeight: vfs * 1.3 }]}>“{clip(text, 220)}” — {reference}</Text>
      </Scroll>
      {!!confession && (
        <Scroll style={{ left: 198, top: 234, width: 92, height: 152 }} label="Daily Confession">
          <Text style={[pt.scrollText, { fontSize: cfs, lineHeight: cfs * 1.3 }]}>{clip(confession, 420)}</Text>
        </Scroll>
      )}

      {/* prayer point */}
      {!!prayer && (
        <Scroll style={{ left: 10, top: 396, width: 192, height: 78 }} label="Prayer Point">
          <Text style={[pt.scrollText, { fontSize: pfs, lineHeight: pfs * 1.3 }]}>{clip(prayer, 300)}</Text>
        </Scroll>
      )}

      {/* Pastor Ayo — cut-out portrait with a soft gold glow, like the flyers */}
      <View style={pt.glow} />
      <Image source={P.pastor} style={pt.pastor} resizeMode="contain" />
      <View style={pt.plate}><Text style={pt.plateText}>Pastor Ayo Shobowale</Text></View>

      {/* footer: app QR + partner */}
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
  more: { position: "absolute", left: 14, top: 378, fontFamily: fonts.bodyBold, fontSize: 5.6, letterSpacing: 0.3, color: "#E9C44A" },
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
