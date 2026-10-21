import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ComponentProps } from "react";
import { MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { colors, radius } from "../../src/theme";
import { Card, Eyebrow, Pill } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { loadContent } from "../../src/lib/content";
import { shortDate } from "../../src/lib/dates";
import type { Sermon } from "../../src/types";

type FontAwesome5Name = ComponentProps<typeof FontAwesome5>["name"];

const PLATFORMS = [
  { key: "youtube", label: "YouTube", icon: "youtube", color: "#FF0000", url: CHURCH.youtube },
  { key: "spotify", label: "Spotify", icon: "spotify", color: "#1DB954", url: CHURCH.spotify },
  { key: "apple", label: "Apple", icon: "apple", color: "#C8A2E0", url: CHURCH.applePodcast },
];

async function open(url: string) {
  if (!url) return;
  try { await WebBrowser.openBrowserAsync(url); } catch { Linking.openURL(url); }
}

export default function Sermons() {
  const [sermons, setSermons] = useState<Sermon[]>([]);

  useEffect(() => { (async () => { const c = await loadContent(); setSermons(c.sermons || []); })(); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1A2C21", colors.pine]} style={styles.hero}>
          <SafeAreaView edges={["top"]}>
            <Eyebrow>Word & Sound</Eyebrow>
            <Text className="text-title font-display text-primary mt-md">The Word doesn't{"\n"}end on Sunday.</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          <View style={styles.platformRow}>
            {PLATFORMS.map((p) => (
              <Pressable key={p.key} onPress={() => open(p.url)} style={styles.platform}>
                <FontAwesome5 name={p.icon} size={22} color={p.color} />
                <Text className="text-body-sm font-body-medium text-primary">{p.label}</Text>
              </Pressable>
            ))}
          </View>

          <Eyebrow>Latest teachings</Eyebrow>
          <View style={{ height: 12 }} />

          {sermons.map((s, i) => (
            <Card key={s.id ?? i} style={{ marginBottom: 14 }}>
              <View style={styles.thumb}>
                <MaterialCommunityIcons name="play-circle" size={44} color={colors.sand} />
                <View style={styles.thumbSeries}>
                  <Text className="text-[11px] font-body-medium text-accent max-w-[220px]" numberOfLines={1}>{s.series}</Text>
                </View>
              </View>
              <View style={{ marginTop: 14 }}>
                <Text className="text-[19px] font-display text-primary">{s.title}</Text>
                <Text className="text-caption font-body text-secondary mt-xs">{s.speaker}{s.date ? ` · ${shortDate(s.date)}` : ""}</Text>
              </View>
              <View style={styles.listenRow}>
                {s.youtube ? <ListenBtn icon="youtube" color="#FF0000" label="Watch" onPress={() => open(s.youtube)} /> : null}
                {s.spotify ? <ListenBtn icon="spotify" color="#1DB954" label="Spotify" onPress={() => open(s.spotify)} /> : null}
                {s.apple ? <ListenBtn icon="apple" color="#C8A2E0" label="Apple" onPress={() => open(s.apple)} /> : null}
              </View>
            </Card>
          ))}

          <Card onPress={() => open(CHURCH.youtube)} style={{ marginTop: 6, alignItems: "center" }}>
            <Text className="text-[14px] font-body-medium text-accent">See everything on our YouTube →</Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

interface ListenBtnProps {
  icon: FontAwesome5Name;
  color: string;
  label: string;
  onPress: () => void;
}

function ListenBtn({ icon, color, label, onPress }: ListenBtnProps) {
  return (
    <Pressable onPress={onPress} style={styles.listenBtn}>
      <FontAwesome5 name={icon} size={14} color={color} />
      <Text className="text-body-sm font-body-medium text-primary">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  platformRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  platform: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 18, alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.line },
  thumb: { height: 150, borderRadius: radius.md, backgroundColor: "#13201A", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  thumbSeries: { position: "absolute", top: 12, left: 12, backgroundColor: "rgba(14,26,20,0.8)", paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill },
  listenRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  listenBtn: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 9, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
});
