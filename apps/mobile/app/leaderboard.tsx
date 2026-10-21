import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius } from "../src/theme";
import { Card } from "../src/components/ui";
import { getLeaderboard } from "../src/lib/leaderboard";
import type { Leaderboard as LeaderboardData, LeaderboardRow } from "../src/types";

export default function Leaderboard() {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardData | null>(null);

  useEffect(() => { (async () => setData(await getLeaderboard()))(); }, []);

  const rows = data?.rows || [];
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1E2F24", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">Consistency Leaderboard</Text>
            <Text className="mt-md text-title font-display text-primary">Who's running{"\n"}hardest with God?</Text>
            <View style={styles.prizeBox}>
              <MaterialCommunityIcons name="trophy" size={18} color={colors.sand} />
              <Text className="flex-1 text-body-sm font-body-medium text-primary">{data?.prizeNote}</Text>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Podium */}
          {top3.length >= 2 ? (
            <View style={styles.podium}>
              {top3[1] && <Podium rank={2} row={top3[1]} />}
              {top3[0] && <Podium rank={1} row={top3[0]} />}
              {top3[2] && <Podium rank={3} row={top3[2]} />}
            </View>
          ) : null}

          {!data?.shared ? (
            <Card style={styles.noteCard}>
              <MaterialCommunityIcons name="information" size={18} color={colors.sand} />
              <Text className="flex-1 text-caption font-body text-secondary">
                You're seeing sample names until the shared leaderboard is switched on. Your real
                points and streak are live. See LEADERBOARD.md to connect everyone.
              </Text>
            </Card>
          ) : null}

          <View style={styles.listHead}>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">Everyone on the app</Text>
            <Text className="text-caption font-body text-muted">{rows.length} believers</Text>
          </View>

          {rest.map((r) => (
            <View key={r.rank} style={[styles.row, r.isMe && styles.rowMe]}>
              <Text className="w-[24px] text-center font-body-bold text-[15px] text-muted">{r.rank}</Text>
              <View style={styles.rowAvatar}>
                {r.photo ? (
                  <Image source={{ uri: r.photo }} style={styles.rowAvatarImg} />
                ) : (
                  <Text className="font-display text-[16px] text-primary">{(r.name || "?")[0].toUpperCase()}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text className={`text-label font-body-medium ${r.isMe ? "text-accent" : "text-primary"}`}>
                  {r.name}{r.isMe ? " (You)" : ""}
                </Text>
                <Text className="mt-[1px] text-micro font-body text-secondary">🔥 {r.streak}-day streak</Text>
              </View>
              <Text className="text-title-sm font-display text-accent">{r.points}</Text>
            </View>
          ))}

          {data && (
            <Text className="mt-3xl text-center text-body-sm font-body text-secondary">
              Your position: #{data.myRank} · keep your streak alive to climb!
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

interface PodiumProps {
  rank: number;
  row: LeaderboardRow;
}

function Podium({ rank, row }: PodiumProps) {
  const isFirst = rank === 1;
  const medal = rank === 1 ? "#E9CE9F" : rank === 2 ? "#C9CBD0" : "#CD8B5E";
  return (
    <View style={[styles.podCol, isFirst && { marginBottom: 0 }]}>
      <View style={[styles.podAvatar, isFirst && styles.podAvatarFirst, { borderColor: medal }]}>
        {row.photo ? (
          <Image source={{ uri: row.photo }} style={[styles.podAvatarImg, isFirst && styles.podAvatarImgFirst]} />
        ) : (
          <Text className={`font-display text-primary ${isFirst ? "text-[28px]" : "text-[22px]"}`}>
            {(row.name || "?")[0].toUpperCase()}
          </Text>
        )}
        {rank <= 2 ? (
          <View style={[styles.crown, { backgroundColor: medal }]}>
            <MaterialCommunityIcons name={isFirst ? "crown" : "trophy"} size={12} color={colors.pine} />
          </View>
        ) : null}
      </View>
      <Text className="max-w-[90px] text-caption font-body-medium text-primary" numberOfLines={1}>{row.isMe ? "You" : row.name}</Text>
      <Text className="mb-md text-micro font-body text-accent">{row.points} pts</Text>
      <View style={[styles.podBar, { height: isFirst ? 64 : rank === 2 ? 46 : 34, backgroundColor: medal }]}>
        <Text className="font-body-bold text-[16px] text-pine">{rank}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 12 },
  prizeBox: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, backgroundColor: "rgba(233,206,159,0.1)", padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)" },
  podium: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 10, marginBottom: 24, marginTop: 8 },
  podCol: { alignItems: "center", flex: 1 },
  podAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 2, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  podAvatarFirst: { width: 72, height: 72, borderRadius: 36 },
  podAvatarImg: { width: 52, height: 52, borderRadius: 26 },
  podAvatarImgFirst: { width: 68, height: 68, borderRadius: 34 },
  crown: { position: "absolute", top: -8, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  podBar: { width: "80%", borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: "center", justifyContent: "flex-start", paddingTop: 6 },
  noteCard: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 16, backgroundColor: "rgba(233,206,159,0.06)", borderColor: "rgba(233,206,159,0.2)" },
  listHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.md, marginBottom: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  rowMe: { borderColor: colors.lineHi, backgroundColor: "rgba(233,206,159,0.08)" },
  rowAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center" },
  rowAvatarImg: { width: 38, height: 38, borderRadius: 19 },
});
