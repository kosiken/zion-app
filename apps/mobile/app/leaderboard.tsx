import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, themed, themeMode, accents } from "../src/theme";
import { Card } from "../src/components/ui";
import { getLeaderboard } from "../src/lib/leaderboard";
import { avatarsFor } from "../src/lib/community";
import type { LeaderboardEntry, LeaderboardPeriod, LeaderboardResult } from "../src/lib/leaderboard";

export default function Leaderboard() {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardResult | null>(null);
  const [period, setPeriod] = useState<LeaderboardPeriod>("month");

  useEffect(() => {
    setData(null);
    (async () => {
      const d = await getLeaderboard({ period });
      // Faces: attach shared profile photos (falls back to initials).
      try {
        const av = await avatarsFor(d.rows.map((r) => r.uid).filter((u): u is string => Boolean(u)));
        d.rows.forEach((r) => { r.photo = r.photo || av[r.uid as string] || null; });
      } catch { /* offline */ }
      setData(d);
    })();
  }, [period]);

  const rows = data?.rows || [];
  const showPodium = rows.length >= 2;
  const top3 = showPodium ? rows.slice(0, 3) : [];
  // Everyone not on the podium is listed — including a lone first member.
  const rest = showPodium ? rows.slice(3) : rows;
  const monthName = new Date().toLocaleDateString(undefined, { month: "long" });
  const me = rows.find((r) => r.isMe);
  const ahead = me && me.rank! > 1 ? rows[me.rank! - 2] : null;
  const gap = ahead ? Math.max(1, ahead.points - me!.points + 1) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={themeMode === "light" ? ["#D9B064", "#EBD7AC", colors.pine] : ["#6B4A1C", "#2B2414", colors.pine]} locations={[0, 0.5, 1]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.kicker}>Top of the Tribe · Leaderboard</Text>
                <Text style={styles.title}>{period === "month" ? "Who's on fire\nthis month?" : "On fire since\nday one."}</Text>
              </View>
              <MaterialCommunityIcons name="trophy" size={48} color={colors.sand} />
            </View>
            <View style={styles.prizeBox}>
              <MaterialCommunityIcons name="trophy" size={18} color={colors.sand} />
              <Text style={styles.prizeText}>{data?.prizeNote}</Text>
            </View>
            <View style={styles.periodRow}>
              {([["month", `This month · ${monthName}`], ["all", "All time"]] as [LeaderboardPeriod, string][]).map(([k, l]) => (
                <Pressable key={k} onPress={() => setPeriod(k)} style={[styles.periodBtn, period === k && styles.periodOn]}>
                  <Text style={[styles.periodTxt, period === k && { color: colors.pine }]}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Podium */}
          {showPodium ? (
            <View style={styles.podium}>
              {top3[1] && <Podium rank={2} row={top3[1]} />}
              {top3[0] && <Podium rank={1} row={top3[0]} />}
              {top3[2] && <Podium rank={3} row={top3[2]} />}
            </View>
          ) : null}

          {data?.state === "offline" ? (
            <Card style={styles.noteCard}>
              <MaterialCommunityIcons name="wifi-off" size={18} color={colors.sand} />
              <Text style={styles.noteText}>
                You're offline. Showing your own score for now — the full standings will load
                when you're back online.
              </Text>
            </Card>
          ) : null}

          {data?.state === "empty" ? (
            <Card style={styles.noteCard}>
              <MaterialCommunityIcons name="account-group-outline" size={18} color={colors.sand} />
              <Text style={styles.noteText}>
                You're first here! As others join and build streaks, they'll appear on the board.
              </Text>
            </Card>
          ) : null}

          {!data?.shared ? (
            <Card style={styles.noteCard}>
              <MaterialCommunityIcons name="information" size={18} color={colors.sand} />
              <Text style={styles.noteText}>
                The shared leaderboard appears once you're signed in to your Zion account.
              </Text>
            </Card>
          ) : null}

          {me && (
            <View style={styles.standing}>
              <View style={styles.standingRank}><Text style={styles.standingRankText}>#{me.rank}</Text></View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.standingTitle}>Your standing</Text>
                <Text style={styles.standingSub}>
                  {me.rank === 1 ? "You're leading — keep the fire burning 🔥" : `${gap} pts to pass ${ahead?.isMe ? "the next person" : ahead?.name}`}
                </Text>
                <View style={styles.standingTrack}>
                  <View style={[styles.standingFill, { width: `${me.rank === 1 ? 100 : Math.min(96, Math.round((me.points / Math.max(1, ahead!.points + 1)) * 100))}%` }]} />
                </View>
              </View>
              <Text style={styles.standingPts}>{me.points}{"\n"}<Text style={styles.standingPtsL}>pts</Text></Text>
            </View>
          )}

          <View style={styles.listHead}>
            <Text style={styles.listHeadText}>Everyone on the app</Text>
            <Text style={styles.listHeadCount}>{rows.length} {rows.length === 1 ? "believer" : "believers"}</Text>
          </View>

          {rest.map((r) => (
            <View key={r.rank} style={[styles.row, r.isMe && styles.rowMe]}>
              <View style={[styles.rankBadge, r.rank! <= 10 && { backgroundColor: "rgba(232,160,92,0.16)" }]}>
                <Text style={[styles.rank, r.rank! <= 10 && { color: accents.ember }]}>{r.rank}</Text>
              </View>
              <View style={styles.rowAvatar}>
                {r.photo ? (
                  <Image source={{ uri: r.photo }} style={styles.rowAvatarImg} />
                ) : (
                  <Text style={styles.rowInitial}>{(r.name || "?")[0].toUpperCase()}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowName, r.isMe && { color: colors.sand }]}>
                  {r.name}{r.isMe ? " (You)" : ""}
                </Text>
                <Text style={styles.rowStreak}>{r.streak > 0 ? `🔥 ${r.streak}-day streak` : "Starting the race"}</Text>
              </View>
              <Text style={styles.rowPoints}>{r.points}</Text>
            </View>
          ))}

          {data && data.myRank ? (
            <Text style={styles.yourRank}>
              Your position: #{data.myRank} · keep your streak alive to climb!
            </Text>
          ) : null}

          {data?.shared ? (
            <Text style={styles.disclaimer}>
              Scores are tracked on each person's device and aren't yet independently verified.
              Prize winners are confirmed by Zion before any award.
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function Podium({ rank, row }: { rank: number; row: LeaderboardEntry }) {
  const isFirst = rank === 1;
  const medal = rank === 1 ? "#E9CE9F" : rank === 2 ? "#C9CBD0" : "#CD8B5E";
  return (
    <View style={[styles.podCol, isFirst && { marginBottom: 0 }]}>
      <View style={[styles.podAvatar, isFirst && styles.podAvatarFirst, { borderColor: medal }]}>
        {row.photo ? (
          <Image source={{ uri: row.photo }} style={[styles.podAvatarImg, isFirst && styles.podAvatarImgFirst]} />
        ) : (
          <Text style={[styles.podInitial, isFirst && { fontSize: 28 }]}>
            {(row.name || "?")[0].toUpperCase()}
          </Text>
        )}
        {rank <= 2 ? (
          <View style={[styles.crown, { backgroundColor: medal }]}>
            <MaterialCommunityIcons name={isFirst ? "crown" : "trophy"} size={12} color={colors.pine} />
          </View>
        ) : null}
      </View>
      <Text style={styles.podName} numberOfLines={1}>{row.isMe ? "You" : row.name}</Text>
      <Text style={styles.podPoints}>{row.points} pts</Text>
      <View style={[styles.podBar, { height: isFirst ? 64 : rank === 2 ? 46 : 34, backgroundColor: medal }]}>
        <Text style={styles.podRank}>{rank}</Text>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  periodRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  periodBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi, alignItems: "center" },
  periodOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  periodTxt: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sage },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 12 },
  kicker: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.cream, marginTop: 8, lineHeight: 30 },
  prizeBox: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, backgroundColor: "rgba(233,206,159,0.1)", padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)" },
  prizeText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.cream, flex: 1 },
  podium: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 10, marginBottom: 24, marginTop: 8 },
  podCol: { alignItems: "center", flex: 1 },
  podAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 2, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  podAvatarFirst: { width: 72, height: 72, borderRadius: 36 },
  podInitial: { fontFamily: fonts.display, fontSize: 22, color: colors.cream },
  podAvatarImg: { width: 52, height: 52, borderRadius: 26 },
  podAvatarImgFirst: { width: 68, height: 68, borderRadius: 34 },
  crown: { position: "absolute", top: -8, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  podName: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.cream, maxWidth: 90 },
  podPoints: { fontFamily: fonts.body, fontSize: 11, color: colors.sand, marginBottom: 8 },
  podBar: { width: "80%", borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: "center", justifyContent: "flex-start", paddingTop: 6 },
  podRank: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.pine },
  noteCard: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 16, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
  standing: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.lineHi, padding: 16, marginBottom: 22 },
  standingRank: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  standingRankText: { fontFamily: fonts.display, fontSize: 20, color: colors.onAccent },
  standingTitle: { fontFamily: fonts.display, fontSize: 17, color: colors.cream },
  standingSub: { fontFamily: fonts.body, fontSize: 12.5, color: colors.sage, marginTop: 2 },
  standingTrack: { height: 6, borderRadius: 3, backgroundColor: colors.line, marginTop: 10, overflow: "hidden" },
  standingFill: { height: 6, borderRadius: 3, backgroundColor: accents.ember },
  standingPts: { fontFamily: fonts.display, fontSize: 22, color: colors.cream, textAlign: "center", marginLeft: 12, lineHeight: 24 },
  standingPtsL: { fontFamily: fonts.body, fontSize: 11, color: colors.sage },
  rankBadge: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.line },
  listHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, marginTop: 4 },
  listHeadText: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand },
  listHeadCount: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.sage, lineHeight: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.md, marginBottom: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  rowMe: { borderColor: colors.lineHi, backgroundColor: "rgba(233,206,159,0.08)" },
  rank: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.sageDim, width: 24, textAlign: "center" },
  rowAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  rowInitial: { fontFamily: fonts.display, fontSize: 16, color: colors.cream },
  rowAvatarImg: { width: 38, height: 38, borderRadius: 19 },
  rowName: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  rowStreak: { fontFamily: fonts.body, fontSize: 11, color: colors.sage, marginTop: 1 },
  rowPoints: { fontFamily: fonts.display, fontSize: 18, color: colors.sand },
  yourRank: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, textAlign: "center", marginTop: 16, lineHeight: 20 },
  disclaimer: { fontFamily: fonts.body, fontSize: 11, color: colors.sageDim, textAlign: "center", marginTop: 14, lineHeight: 16 },
}));
