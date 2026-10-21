import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { colors, radius } from "../../src/theme";
import { Card, Eyebrow, Pill } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { loadContent } from "../../src/lib/content";
import { shortDate } from "../../src/lib/dates";
import type { IconName, Update } from "../../src/types";

type Router = ReturnType<typeof useRouter>;

interface QuickLink {
  icon: IconName;
  label: string;
  sub: string;
  action: (r: Router) => void;
}

interface Social {
  icon: IconName;
  label: string;
  url: string;
}

async function open(url: string) {
  if (!url) return;
  try { await WebBrowser.openBrowserAsync(url); } catch { Linking.openURL(url); }
}

const LINKS: QuickLink[] = [
  { icon: "account-plus", label: "Find a church home", sub: "Plan your first visit", action: (r) => open(CHURCH.genzealRegister) },
  { icon: "calendar-star", label: "Register for GenZeal", sub: "The Outpouring 2026", action: (r) => open(CHURCH.genzealRegister) },
  { icon: "hand-heart", label: "Give / Partner", sub: "Sow into the move", action: (r) => r.push("/give") },
  { icon: "trophy", label: "Leaderboard", sub: "This cycle's trivia standings", action: (r) => r.push("/leaderboard") },
  { icon: "bell-ring", label: "Reminders", sub: "Prayer, devotion & study", action: (r) => r.push("/reminders") },
  { icon: "account-circle", label: "My profile", sub: "Name & stats", action: (r) => r.push("/profile") },
];

const SOCIALS: Social[] = [
  { icon: "youtube", label: "YouTube", url: CHURCH.youtube },
  { icon: "spotify", label: "Spotify", url: CHURCH.spotify },
  { icon: "instagram", label: "Instagram", url: CHURCH.instagram },
];

export default function More() {
  const router = useRouter();
  const [updates, setUpdates] = useState<Update[]>([]);

  useEffect(() => { (async () => { const c = await loadContent(); setUpdates(c.updates || []); })(); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1A2C21", colors.pine]} style={styles.hero}>
          <SafeAreaView edges={["top"]}>
            <Eyebrow>{CHURCH.tagline}</Eyebrow>
            <Text className="text-title-lg font-display text-primary mt-md">More of Zion.</Text>
            <Text className="text-[15px] font-display-italic text-accent mt-lg">"{CHURCH.vision}"</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Updates feed */}
          <Eyebrow>Weekly updates</Eyebrow>
          <View style={{ height: 12 }} />
          {updates.map((u, i) => (
            <Card key={u.id ?? i} onPress={() => router.push({ pathname: "/update", params: u.id ? { id: u.id } : { i: String(i) } })} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
                <Pill tone="sage">{u.category || "News"}</Pill>
                <Text className="text-micro font-body text-muted self-center">{shortDate(u.date)}</Text>
              </View>
              <Text className="text-title-sm font-display text-primary mb-xs">{u.title}</Text>
              <Text className="text-body-sm font-body text-secondary" numberOfLines={2}>{u.body}</Text>
            </Card>
          ))}

          {/* Quick links */}
          <Eyebrow style={{ marginTop: 10 }}>Quick links</Eyebrow>
          <View style={{ height: 12 }} />
          {LINKS.map((l) => (
            <Pressable key={l.label} onPress={() => l.action(router)} style={styles.linkRow}>
              <View style={styles.linkIcon}>
                <MaterialCommunityIcons name={l.icon} size={20} color={colors.sand} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text className="text-label font-body-medium text-primary">{l.label}</Text>
                <Text className="text-caption font-body text-secondary mt-xxs">{l.sub}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.sageDim} />
            </Pressable>
          ))}

          {/* About */}
          <Card style={styles.about}>
            <Text className="text-title-sm font-display text-primary mb-lg">Zion, The City of God</Text>
            <Text className="text-body-sm font-body text-secondary text-center">{CHURCH.location}</Text>
            <Text className="text-body-sm font-body text-secondary text-center">{CHURCH.serviceTime}</Text>
            <Pressable onPress={() => Linking.openURL(`mailto:${CHURCH.email}`)}>
              <Text className="text-body-sm font-body-medium text-accent mt-md">{CHURCH.email}</Text>
            </Pressable>
            <View style={styles.socialRow}>
              {SOCIALS.map((s) => (
                <Pressable key={s.label} onPress={() => open(s.url)} style={styles.social}>
                  <MaterialCommunityIcons name={s.icon} size={22} color={colors.cream} />
                </Pressable>
              ))}
            </View>
          </Card>

          <Text className="text-[13px] font-display-italic text-muted text-center mt-5xl">Raising perfect men in Christ. ✦</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  linkRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  linkIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  about: { marginTop: 18, alignItems: "center" },
  socialRow: { flexDirection: "row", gap: 14, marginTop: 18 },
  social: { width: 46, height: 46, borderRadius: 23, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
});
