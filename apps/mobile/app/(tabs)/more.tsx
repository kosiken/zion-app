import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Linking } from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { colors, fonts, radius, accents, themed, onPhoto } from "../../src/theme";
import PhotoHero, { PHOTOS, GlassButton } from "../../src/components/PhotoHero";
import { useTheme } from "../../src/lib/ThemeContext";
import { Card, Eyebrow, Pill, ZionMark } from "../../src/components/ui";
import { CHURCH, FEATURES } from "../../src/config";
import { loadContent, upcomingEvents } from "../../src/lib/content";
import { shortDate } from "../../src/lib/dates";
import type { ComponentProps } from "react";

import type { EventItem, UpdateItem } from "../../src/types";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
type AppRouter = ReturnType<typeof useRouter>;
interface QuickLink {
  icon: IconName;
  color: string;
  label: string;
  sub: string;
  action: (r: AppRouter) => void;
}
interface SocialLink {
  icon: IconName;
  label: string;
  url: string | undefined;
}

async function open(url: string | null | undefined) {
  if (!url) return;
  try { await WebBrowser.openBrowserAsync(url); } catch { Linking.openURL(url); }
}

const LINKS: QuickLink[] = [
  { icon: "account-plus", color: accents.sky, label: "Find a church home", sub: "Make Zion your home", action: (r: AppRouter) => open(CHURCH.joinLink) },
  ...(FEATURES.community ? [{ icon: "account-group", color: accents.rose, label: "Your Tribe", sub: "See who's showing up today · wave, hype, celebrate", action: (r: AppRouter) => r.push("/community") } satisfies QuickLink] : []),
  { icon: "sprout", color: accents.teal, label: "Roots Academy", sub: "Membership class, courses & certificates", action: (r: AppRouter) => r.push("/roots") },
  { icon: "book-open-page-variant", color: accents.ember, label: "Holy Bible", sub: "Read, compare, highlight & share", action: (r: AppRouter) => r.push("/bible") },
  { icon: "notebook-outline", color: accents.teal, label: "Journal", sub: "Every word God has spoken to you", action: (r: AppRouter) => r.push("/journal") },
  { icon: "hand-heart", color: colors.sand, label: "Partner with Zion", sub: "Sow into the move of God", action: (r: AppRouter) => r.push("/give") },
  { icon: "trophy", color: accents.ember, label: "Top of the Tribe", sub: "This month's leaderboard", action: (r: AppRouter) => r.push("/leaderboard") },
  { icon: "bell-ring", color: accents.violet, label: "Reminders", sub: "Never miss your time with Him", action: (r: AppRouter) => r.push("/reminders") },
  { icon: "account-circle", color: accents.sky, label: "My profile", sub: "Photo, name, appearance", action: (r: AppRouter) => r.push("/profile") },
];

// Read at render time so links edited in the dashboard take effect.
const socials = (): SocialLink[] => [
  { icon: "youtube", label: "YouTube", url: CHURCH.youtube },
  { icon: "spotify", label: "Spotify", url: CHURCH.spotify },
  { icon: "instagram", label: "Instagram", url: CHURCH.instagram },
  { icon: "web", label: "Website", url: CHURCH.website },
];

export default function More() {
  const router = useRouter();
  const { mode, toggle } = useTheme();
  const [updates, setUpdates] = useState<UpdateItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      setUpdates(c.updates || []);
      setEvents(upcomingEvents(c.events));
    })();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <PhotoHero
          source={PHOTOS.more}
          tint={["rgba(125,90,140,0.45)", "rgba(7,17,12,0.25)", colors.scrim]}
          height={360}
          right={
            <GlassButton onPress={toggle} label={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
              <MaterialCommunityIcons name={mode === "light" ? "weather-night" : "white-balance-sunny"} size={20} color={onPhoto.text} />
            </GlassButton>
          }
        >
          <Eyebrow style={{ color: onPhoto.gold }}>{CHURCH.tagline}</Eyebrow>
          <Text style={styles.heroTitle}>Everything Zion.</Text>
          <Text style={styles.vision}>“{CHURCH.vision}”</Text>
        </PhotoHero>

        <View style={{ padding: 20 }}>
          {/* Upcoming events (posted from the dashboard) */}
          {events.length > 0 && (
            <>
              <Eyebrow>On the calendar</Eyebrow>
              <View style={{ height: 12 }} />
              {events.map((e) => (
                <Card key={e.id || e.title} onPress={e.link ? () => open(e.link) : undefined} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
                    <Pill tone="sand">{shortDate(e.date)}{e.endDate && e.endDate !== e.date ? ` – ${shortDate(e.endDate)}` : ""}</Pill>
                    {!!e.time && <Text style={styles.date}>{e.time}</Text>}
                  </View>
                  <Text style={styles.updateTitle} numberOfLines={2}>{e.title}</Text>
                  {!!e.location && <Text style={styles.updateBody} numberOfLines={1}>{e.location}</Text>}
                  {!!e.description && <Text style={[styles.updateBody, { marginTop: 4 }]} numberOfLines={3}>{e.description}</Text>}
                  {!!e.link && <Text style={styles.aboutEmail}>{e.linkLabel || "Learn more"} →</Text>}
                </Card>
              ))}
              <View style={{ height: 10 }} />
            </>
          )}

          {/* Updates feed */}
          <Eyebrow>Happening at Zion</Eyebrow>
          <View style={{ height: 12 }} />
          {updates.map((u, i) => (
            <Card key={i} onPress={() => router.push({ pathname: "/update", params: { i: String(i), ...(u.id ? { id: u.id } : {}) } })} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
                <Pill tone="sage">{u.category || "News"}</Pill>
                <Text style={styles.date}>{shortDate(u.date)}</Text>
              </View>
              <Text style={styles.updateTitle} numberOfLines={2}>{u.title}</Text>
              <Text style={styles.updateBody} numberOfLines={2}>{u.body}</Text>
            </Card>
          ))}

          {/* Quick links */}
          <Eyebrow style={{ marginTop: 10 }}>Find your way</Eyebrow>
          <View style={{ height: 12 }} />
          {LINKS.map((l) => (
            <Pressable key={l.label} onPress={() => l.action(router)} style={styles.linkRow}>
              <View style={[styles.linkIcon, { backgroundColor: (l.color || colors.sand) + "1F" }]}>
                <MaterialCommunityIcons name={l.icon} size={20} color={l.color || colors.sand} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.linkLabel}>{l.label}</Text>
                <Text style={styles.linkSub}>{l.sub}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={colors.sageDim} />
            </Pressable>
          ))}

          {/* About */}
          <Card style={styles.about}>
            <Text style={styles.aboutTitle}>Zion, The City of God</Text>
            <Text style={styles.aboutText}>{CHURCH.location}</Text>
            <Text style={styles.aboutText}>{CHURCH.serviceTime}</Text>
            <Pressable onPress={() => Linking.openURL(`mailto:${CHURCH.email}`)}>
              <Text style={styles.aboutEmail}>{CHURCH.email}</Text>
            </Pressable>
            <View style={styles.socialRow}>
              {socials().filter((x) => x.url).map((s) => (
                <Pressable key={s.label} onPress={() => open(s.url)} style={styles.social}>
                  <MaterialCommunityIcons name={s.icon} size={22} color={colors.cream} />
                </Pressable>
              ))}
            </View>
          </Card>

          <Pressable onPress={() => open(CHURCH.privacyPolicy)} style={{ alignSelf: "center", marginTop: 18, padding: 6 }}>
            <Text style={{ fontFamily: fonts.body, fontSize: 12.5, color: colors.sageDim, textDecorationLine: "underline" }}>Privacy policy</Text>
          </Pressable>
          <Text style={styles.footer}>Raising perfect men in Christ. ✦</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  hero: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTitle: { fontFamily: fonts.display, fontSize: 30, color: onPhoto.text, marginTop: 8 },
  vision: { fontFamily: fonts.displayItalic, fontSize: 15, color: onPhoto.gold, marginTop: 10 },
  date: { fontFamily: fonts.body, fontSize: 11, color: colors.sageDim, alignSelf: "center" },
  updateTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.cream, marginBottom: 4 },
  updateBody: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, lineHeight: 19 },
  linkRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 14, backgroundColor: colors.card, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  linkIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  linkLabel: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  linkSub: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, marginTop: 2 },
  about: { marginTop: 18, alignItems: "center" },
  aboutTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.cream, marginBottom: 10 },
  aboutText: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, textAlign: "center", lineHeight: 20 },
  aboutEmail: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.sand, marginTop: 8 },
  socialRow: { flexDirection: "row", gap: 14, marginTop: 18 },
  social: { width: 46, height: 46, borderRadius: 23, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
  footer: { fontFamily: fonts.displayItalic, fontSize: 13, color: colors.sageDim, textAlign: "center", marginTop: 24 },
}));
