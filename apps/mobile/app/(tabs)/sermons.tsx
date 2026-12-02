import type { SermonItem } from "../../src/types";
import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Linking, Image, RefreshControl } from "react-native";
import { ScrollView } from "../../src/components/core";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { colors, fonts, radius, accents, themed } from "../../src/theme";
import PhotoHero, { PHOTOS } from "../../src/components/PhotoHero";
import { Card, Eyebrow, Pill } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { loadContent } from "../../src/lib/content";
import { shortDate } from "../../src/lib/dates";

// Read at render time so dashboard edits apply.
const platforms = () => [
  { key: "youtube", label: "YouTube", icon: "youtube", color: "#FF0000", url: CHURCH.youtube },
  { key: "spotify", label: "Spotify", icon: "spotify", color: "#1DB954", url: CHURCH.spotify },
  { key: "apple", label: "Apple", icon: "apple", color: "#C8A2E0", url: CHURCH.applePodcast },
];

// A YouTube video link → its thumbnail image (no API key needed).
function youtubeThumb(url: string | null | undefined): string | null {
  const m = String(url || "").match(/(?:youtu\.be\/|v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}

async function open(url: string | null | undefined) {
  if (!url) return;
  try { await WebBrowser.openBrowserAsync(url); } catch { Linking.openURL(url); }
}

type FA5IconName = React.ComponentProps<typeof FontAwesome5>["name"];
interface ListenBtnProps {
  icon: FA5IconName;
  color: string;
  label: string;
  onPress?: () => void;
}

export default function Sermons() {
  const router = useRouter();
  const [sermons, setSermons] = useState<SermonItem[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (force = false) => { const c = await loadContent({ force }); setSermons(c.sermons || []); };
  useEffect(() => { load(); }, []);
  const onRefresh = async () => { setRefreshing(true); await load(true); setRefreshing(false); };
  const takeNotes = (s?: SermonItem | null) => router.push({ pathname: "/sermon-note", params: s ? { title: s.title, speaker: s.speaker, date: s.date } : {} });

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.sand} />}>
        <PhotoHero source={PHOTOS.sermons} tint={["rgba(24,35,58,0.5)", "rgba(7,17,12,0.25)", colors.scrim]} height={460} position="top" eyebrow="Fresh Fire" title={"The Word that\nchanges everything."} titleSize={32} />

        <View style={{ padding: 20 }}>
          <View style={styles.platformRow}>
            {platforms().filter((p) => p.url).map((p) => (
              <Pressable key={p.key} onPress={() => open(p.url)} style={styles.platform}>
                <FontAwesome5 name={p.icon} size={22} color={p.color} />
                <Text style={styles.platformLabel}>{p.label}</Text>
              </Pressable>
            ))}
          </View>

          <Card onPress={() => takeNotes(null)} style={styles.notesCard}>
            <MaterialCommunityIcons name="notebook-edit-outline" size={24} color={colors.sand} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.notesTitle}>In service right now?</Text>
              <Text style={styles.sermonMeta}>Open your notebook — it saves as you write.</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.sageDim} />
          </Card>

          <Eyebrow>Fresh from the pulpit</Eyebrow>
          <View style={{ height: 12 }} />

          {sermons !== null && sermons.length === 0 && (
            <Text style={styles.empty}>New messages land here every week. Until then, catch up on our channels above.</Text>
          )}
          {(sermons || []).map((s, i) => {
            const thumb = s.thumb || youtubeThumb(s.youtube);
            return (
              <Card key={s.id || i} style={{ marginBottom: 14, padding: i === 0 ? 0 : undefined, overflow: "hidden" }}>
                {i === 0 && <Text style={styles.latest}>New this week</Text>}
                <Pressable onPress={() => open(s.youtube || s.spotify || s.apple)} style={[styles.thumb, i === 0 && styles.thumbFeatured]} accessibilityLabel={`Play ${s.title}`}>
                  {thumb ? <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                  <View style={styles.playBadge}><MaterialCommunityIcons name="play" size={30} color={colors.pine} /></View>
                  {!!s.series && (
                    <View style={styles.thumbSeries}>
                      <Text style={styles.thumbSeriesText} numberOfLines={1}>{s.series}</Text>
                    </View>
                  )}
                </Pressable>
                <View style={{ marginTop: 14, paddingHorizontal: i === 0 ? 18 : 0 }}>
                  <Text style={[styles.sermonTitle, i === 0 && { fontSize: 23 }]} numberOfLines={2}>{s.title}</Text>
                  <Text style={styles.sermonMeta} numberOfLines={1}>{s.speaker}{s.date ? ` · ${shortDate(s.date)}` : ""}</Text>
                </View>
                <View style={[styles.listenRow, i === 0 && { paddingHorizontal: 18, paddingBottom: 18 }]}>
                  {s.youtube ? <ListenBtn icon="youtube" color="#FF0000" label="Watch" onPress={() => open(s.youtube)} /> : null}
                  {s.spotify ? <ListenBtn icon="spotify" color="#1DB954" label="Spotify" onPress={() => open(s.spotify)} /> : null}
                  {s.apple ? <ListenBtn icon="apple" color="#C8A2E0" label="Apple" onPress={() => open(s.apple)} /> : null}
                  <ListenBtn icon="pen" color={colors.sand} label="Notes" onPress={() => takeNotes(s)} />
                </View>
              </Card>
            );
          })}

          <Card onPress={() => open(CHURCH.youtube)} style={{ marginTop: 6, alignItems: "center" }}>
            <Text style={styles.moreText}>Every message, on our YouTube →</Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

function ListenBtn({ icon, color, label, onPress }: ListenBtnProps) {
  return (
    <Pressable onPress={onPress} style={styles.listenBtn}>
      <FontAwesome5 name={icon} size={14} color={color} />
      <Text style={styles.listenText}>{label}</Text>
    </Pressable>
  );
}

const styles = themed(() => ({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.cream, marginTop: 8, lineHeight: 30 },
  platformRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  platform: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 18, alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.line },
  platformLabel: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.cream },
  thumb: { height: 150, borderRadius: radius.md, backgroundColor: "#13201A", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  thumbSeries: { position: "absolute", top: 12, left: 12, backgroundColor: "rgba(14,26,20,0.8)", paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill },
  thumbSeriesText: { fontFamily: fonts.bodyMed, fontSize: 11, color: colors.sand, maxWidth: 220 },
  sermonTitle: { fontFamily: fonts.display, fontSize: 19, color: colors.cream },
  sermonMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, marginTop: 4 },
  listenRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  latest: { position: "absolute", zIndex: 2, top: 14, right: 14, fontFamily: fonts.bodyMed, fontSize: 10.5, letterSpacing: 1.4, textTransform: "uppercase", color: colors.pine, backgroundColor: accents.ember, borderRadius: 100, paddingVertical: 5, paddingHorizontal: 10, overflow: "hidden" },
  thumbFeatured: { height: 220, borderRadius: 0, borderWidth: 0 },
  playBadge: { width: 58, height: 58, borderRadius: 29, backgroundColor: "rgba(233,206,159,0.92)", alignItems: "center", justifyContent: "center", paddingLeft: 3 },
  notesCard: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  notesTitle: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.sage, textAlign: "center", lineHeight: 21, marginVertical: 16 },
  listenBtn: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  listenText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.cream },
  moreText: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.sand },
}));
