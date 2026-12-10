// Digital membership certificate (Roots 101). Unique number + a QR code that
// opens zion-tcog.web.app/verify, which checks it against the Zion records.
// The printed copy is presented on Certificate Sunday.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, Image, Platform, Share } from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import QRCode from "qrcode";
import { colors, fonts, radius, themed } from "../../src/theme";
import { getJSON, KEYS } from "../../src/lib/storage";
import { loadCourses } from "../../src/lib/rootsContent";
import { getRoots, issueCertificate, courseProgress, nextCertificateSunday, publishCertificate } from "../../src/lib/roots";
import { COURSES } from "../../src/data/roots";
import type { RootsCertificate } from "../../src/lib/roots";
import type { LocalProfile } from "../../src/lib/profile";
import type { StyleProp, ViewStyle } from "react-native";

const VERIFY = "https://zion-tcog.web.app/verify?c=";
const LOGO = require("../../assets/brand/logo-green.png");
const MARK = require("../../assets/brand/zion-mark-sand.png");
const PAPER = require("../../assets/poster/parchment.png");
const GREEN = "#123524", GOLD = "#B8892B", GOLD_HI = "#E3C273", INK = "#1E2B23";

// Small gold corner flourish.
function Corner({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ position: "absolute", width: 34, height: 34 }, style]}>
      <View style={{ position: "absolute", top: 0, left: 0, width: 34, height: 2, backgroundColor: GOLD }} />
      <View style={{ position: "absolute", top: 0, left: 0, width: 2, height: 34, backgroundColor: GOLD }} />
      <View style={{ position: "absolute", top: 6, left: 6, width: 18, height: 1, backgroundColor: GOLD }} />
      <View style={{ position: "absolute", top: 6, left: 6, width: 1, height: 18, backgroundColor: GOLD }} />
      <View style={{ position: "absolute", top: 10, left: 10, width: 6, height: 6, backgroundColor: GOLD, transform: [{ rotate: "45deg" }] }} />
    </View>
  );
}
function Divider() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginVertical: 9 }}>
      <LinearGradient colors={["transparent", GOLD]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: 62, height: 1 }} />
      <View style={{ width: 6, height: 6, backgroundColor: GOLD, transform: [{ rotate: "45deg" }] }} />
      <LinearGradient colors={[GOLD, "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: 62, height: 1 }} />
    </View>
  );
}
function Seal({ course }: { course: string }) {
  return (
    <View style={{ alignItems: "center" }}>
      <LinearGradient colors={[GOLD_HI, GOLD, "#8C6418"]} style={{ width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: "rgba(255,248,225,0.8)", borderStyle: "dashed", alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: GREEN, alignItems: "center", justifyContent: "center" }}>
            <Image source={MARK} style={{ width: 22, height: 21 }} resizeMode="contain" />
          </View>
        </View>
      </LinearGradient>
      <View style={{ flexDirection: "row", marginTop: -8 }}>
        <View style={{ width: 10, height: 14, backgroundColor: GREEN, transform: [{ rotate: "14deg" }] }} />
        <View style={{ width: 10, height: 14, backgroundColor: GOLD, marginLeft: 4, transform: [{ rotate: "-14deg" }] }} />
      </View>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 6.5, letterSpacing: 1.4, color: GREEN, marginTop: 3 }}>ROOTS {course}</Text>
    </View>
  );
}

function QR({ value, size = 64, color = "#0B2A18" }: { value: string; size?: number; color?: string }) {
  const m = useMemo(() => { try { return QRCode.create(value, { errorCorrectionLevel: "M" }).modules; } catch { return null; } }, [value]);
  if (!m) return null;
  const cell = size / (m.size + 2);
  return (
    <View style={{ width: size, height: size, padding: cell, backgroundColor: "#fff" }}>
      {Array.from({ length: m.size }, (_, y) => (
        <View key={y} style={{ flexDirection: "row" }}>
          {Array.from({ length: m.size }, (_, x) => (
            <View key={x} style={{ width: cell, height: cell, backgroundColor: m.get(y, x) ? color : "#fff" }} />
          ))}
        </View>
      ))}
    </View>
  );
}

export default function Certificate() {
  const router = useRouter();
  const { course = "101" } = useLocalSearchParams();
  const [cert, setCert] = useState<RootsCertificate | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const card = useRef(null);
  const c = COURSES[String(course)];

  useEffect(() => {
    (async () => {
      await loadCourses();
      const s = await getRoots();
      if (!courseProgress(s, String(course))?.graduated) return router.back();
      const profile: Partial<LocalProfile> = (await getJSON<LocalProfile>(KEYS.profile)) || {};
      const s2 = await issueCertificate(String(course), profile.name || "Zion member");
      const ct = s2.certificates[String(course)];
      setCert(ct);
      publishCertificate(String(course), ct);
    })();
  }, [course]);

  if (!cert || !c) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;
  const date = new Date(cert.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const sunday = nextCertificateSunday(new Date(cert.issuedAt));

  const share = async () => {
    setBusy(true); setNote("");
    try {
      const { captureRef } = require("react-native-view-shot");
      if (Platform.OS === "web") {
        const uri = await captureRef(card, { format: "png", width: 1080, height: 1571, result: "data-uri" });
        const a = document.createElement("a"); a.href = uri; a.download = `Zion-Roots-${cert.number}.png`; document.body.appendChild(a); a.click(); a.remove();
        setNote("Certificate downloaded.");
      } else {
        const Sharing = require("expo-sharing");
        const uri = await captureRef(card, { format: "png", quality: 1, width: 1080, height: 1571, result: "tmpfile" });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png", dialogTitle: "My Roots certificate" });
        else await Share.share({ url: uri });
      }
    } catch (e: unknown) {
      if (!/cancel|abort/i.test(String((e as Error)?.message || e))) setNote("Couldn't make the picture on this device.");
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <SafeAreaView edges={["top"]} style={st.top}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={st.back} accessibilityLabel="Back"><MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} /></Pressable>
        <Text style={st.topText}>My certificate</Text>
      </SafeAreaView>
      <ScrollView contentContainerStyle={{ alignItems: "center", padding: 20, paddingBottom: 40 }}>
        <View ref={card} collapsable={false} style={st.cert}>
          <Image source={PAPER} style={st.paper} resizeMode="cover" />
          <LinearGradient colors={["rgba(255,250,236,0.55)", "rgba(255,248,230,0.15)", "rgba(233,206,159,0.35)"]} style={st.fill} />
          <View style={st.band} />
          <View style={st.goldLine} />
          <View style={st.goldLine2} />
          <Corner style={{ top: 22, left: 22 }} />
          <Corner style={{ top: 22, right: 22, transform: [{ scaleX: -1 }] }} />
          <Corner style={{ bottom: 22, left: 22, transform: [{ scaleY: -1 }] }} />
          <Corner style={{ bottom: 22, right: 22, transform: [{ scaleX: -1 }, { scaleY: -1 }] }} />
          <Image source={MARK} style={st.watermark} resizeMode="contain" />

          <Image source={LOGO} style={{ width: 104, height: 24, marginTop: 38 }} resizeMode="contain" />
          <Text style={st.academy}>ROOTS ACADEMY</Text>
          <Text style={st.heading}>Certificate</Text>
          <Text style={st.headingSub}>of Membership</Text>
          <Divider />
          <Text style={st.presented}>This is to certify that</Text>
          <Text style={st.name} numberOfLines={1} adjustsFontSizeToFit>{cert.name}</Text>
          <View style={st.nameLine} />
          <Text style={st.body}>
            has faithfully completed <Text style={{ fontFamily: fonts.bodyBold }}>{c.title}</Text> and is joyfully welcomed as a member of Zion, The City of God, qualified to serve as a worker.
          </Text>
          <Text style={st.verse}>“Rooted and built up in him, and stablished in the faith.”{"\n"}Colossians 2:7</Text>

          <View style={st.footer}>
            <View style={st.sigCol}>
              <Text style={st.sign} numberOfLines={1}>Ayo Shobowale</Text>
              <View style={st.signLine} />
              <Text style={st.small}>LEAD PASTOR</Text>
            </View>
            <Seal course={String(course)} />
            <View style={st.sigCol}>
              <Text style={st.dateText} numberOfLines={1} adjustsFontSizeToFit>{date}</Text>
              <View style={st.signLine} />
              <Text style={st.small}>DATE AWARDED</Text>
            </View>
          </View>

          <View style={st.verifyRow}>
            <QR value={VERIFY + cert.number} size={40} color={GREEN} />
            <View>
              <Text style={st.number}>No. {cert.number}</Text>
              <Text style={st.verifyText}>Scan or visit zion-tcog.web.app/verify</Text>
            </View>
          </View>
        </View>

        <Pressable onPress={share} disabled={busy} style={[st.btn, busy && { opacity: 0.6 }]}>
          <MaterialCommunityIcons name="share-variant" size={18} color={colors.onAccent} />
          <Text style={st.btnText}>{busy ? "Preparing…" : "Save or share my certificate"}</Text>
        </Pressable>
        {!!note && <Text style={st.note}>{note}</Text>}
        <Text style={st.note}>
          Your printed certificate will be presented in service on Certificate Sunday{sunday ? `, ${sunday.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}` : ""}. You can now become a worker in Zion: tell the Roots team which department you'll serve in. Next course: Roots 201 · Grow.
        </Text>
      </ScrollView>
    </View>
  );
}

const st = themed(() => ({
  top: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingBottom: 10, backgroundColor: colors.pine2 },
  back: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  topText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  cert: { width: 330, height: 480, alignItems: "center", overflow: "hidden", borderRadius: 4, backgroundColor: "#F6EBD3" },
  paper: { position: "absolute", top: -40, left: -60, width: 450, height: 560 },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" },
  band: { position: "absolute", top: 8, left: 8, right: 8, bottom: 8, borderWidth: 5, borderColor: GREEN },
  goldLine: { position: "absolute", top: 16, left: 16, right: 16, bottom: 16, borderWidth: 1.2, borderColor: GOLD },
  goldLine2: { position: "absolute", top: 19, left: 19, right: 19, bottom: 19, borderWidth: 0.5, borderColor: GOLD + "99" },
  watermark: { position: "absolute", top: 150, width: 200, height: 188, opacity: 0.06, tintColor: GREEN },
  academy: { fontFamily: fonts.bodyBold, fontSize: 8, letterSpacing: 3.2, color: GOLD, marginTop: 9 },
  heading: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, color: GREEN, marginTop: 4, letterSpacing: 0.5 },
  headingSub: { fontFamily: fonts.displayItalic, fontSize: 15, color: GOLD, marginTop: -2 },
  presented: { fontFamily: fonts.displayItalic, fontSize: 11.5, color: INK + "CC" },
  name: { fontFamily: fonts.display, fontSize: 27, color: GREEN, marginTop: 4, textAlign: "center", paddingHorizontal: 40, alignSelf: "stretch" },
  nameLine: { width: 190, height: 1, backgroundColor: GOLD, marginTop: 2 },
  body: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 16, color: INK, textAlign: "center", marginTop: 9, paddingHorizontal: 42 },
  verse: { fontFamily: fonts.displayItalic, fontSize: 9.5, lineHeight: 14, color: GOLD, textAlign: "center", marginTop: 8, paddingHorizontal: 44 },
  footer: { position: "absolute", left: 34, right: 34, bottom: 66, flexDirection: "row", alignItems: "flex-end", gap: 8 },
  sigCol: { alignItems: "center", flex: 1, paddingBottom: 12 },
  sign: { fontFamily: fonts.displayItalic, fontSize: 13, color: GREEN },
  dateText: { fontFamily: fonts.bodyMed, fontSize: 10, color: GREEN },
  signLine: { alignSelf: "stretch", height: 1, backgroundColor: GREEN + "99", marginTop: 3 },
  small: { fontFamily: fonts.bodyBold, fontSize: 6.5, letterSpacing: 1.2, color: INK + "AA", marginTop: 4 },
  verifyRow: { position: "absolute", bottom: 28, left: 36, right: 36, flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center" },
  number: { fontFamily: fonts.bodyBold, fontSize: 8.5, letterSpacing: 1.2, color: GREEN },
  verifyText: { fontFamily: fonts.body, fontSize: 7, color: INK + "AA", marginTop: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "stretch", paddingVertical: 15, borderRadius: radius.pill, backgroundColor: colors.sand, marginTop: 22 },
  btnText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.onAccent },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.sage, textAlign: "center", marginTop: 14, paddingHorizontal: 10 },
}));
