import { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius } from "../src/theme";
import { Button, Card } from "../src/components/ui";
import { LEADERBOARD } from "../src/config";
import { loadLeaderboard } from "../src/lib/leaderboard";
import type { LeaderboardResult, LeaderboardRow } from "../src/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function shortDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export default function Leaderboard() {
  const router = useRouter();
  const [data, setData] = useState<LeaderboardResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setData(null);
      loadLeaderboard().then((result) => { if (active) setData(result); });
      return () => { active = false; };
    }, [attempt]),
  );

  const board = data?.kind === "board" ? data.board : null;
  const rows = board?.rows || [];
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);
  const me = board?.me ?? null;
  const meOutside = me && !rows.some((r) => r.isMe) ? me : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1E2F24", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">
              {board ? (board.final ? "Final results" : "Trivia Leaderboard") : "Trivia Leaderboard"}
            </Text>
            <Text className="mt-md text-title font-display text-primary">{board ? board.cycle.title : "Who knows the Word?"}</Text>
            {board ? (
              <Text className="mt-xs text-body-sm font-body text-secondary">
                {board.final ? `Ended ${shortDate(board.cycle.endAt)}` : `Ends ${shortDate(board.cycle.endAt)}`}
              </Text>
            ) : null}
            <View style={styles.prizeBox}>
              <MaterialCommunityIcons name="trophy" size={18} color={colors.sand} />
              <Text className="flex-1 text-body-sm font-body-medium text-primary">{LEADERBOARD.prizeNote}</Text>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {data === null ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.sand} />
              <Text className="mt-md font-body text-[13px] text-secondary">Loading leaderboard…</Text>
            </View>
          ) : data.kind === "unsupported" ? (
            <Message icon="cellphone" text="The leaderboard is available in the Zion app. Trivia on the web is practice only." />
          ) : data.kind === "none" ? (
            <Message icon="trophy-outline" text="No leaderboard running right now. Check back soon!" />
          ) : data.kind === "error" ? (
            <>
              <Message icon="wifi-off" text={data.message} />
              <Button title="Try again" onPress={() => setAttempt((a) => a + 1)} />
            </>
          ) : (
            <>
              {data.stale ? (
                <Card style={styles.noteCard}>
                  <MaterialCommunityIcons name="wifi-off" size={18} color={colors.sand} />
                  <Text className="flex-1 text-caption font-body text-secondary">
                    You're offline — showing the board from {shortDate(data.board.fetchedAt)}.
                  </Text>
                  <Pressable onPress={() => setAttempt((a) => a + 1)}>
                    <Text className="text-caption font-body-bold text-accent">Retry</Text>
                  </Pressable>
                </Card>
              ) : null}

              {rows.length === 0 ? (
                <Message icon="trophy-outline" text={data.board.final ? "Nobody scored in this cycle." : "No scores yet — play a trivia set to be first!"} />
              ) : null}

              {top3.length >= 2 ? (
                <View style={styles.podium}>
                  {top3[1] && <Podium rank={2} row={top3[1]} />}
                  {top3[0] && <Podium rank={1} row={top3[0]} />}
                  {top3[2] && <Podium rank={3} row={top3[2]} />}
                </View>
              ) : null}

              {rows.length > 0 ? (
                <View style={styles.listHead}>
                  <Text className="text-eyebrow font-body-medium uppercase text-accent">Top {rows.length}</Text>
                </View>
              ) : null}

              {(top3.length >= 2 ? rest : rows).map((r) => <Row key={r.uid} row={r} />)}

              {meOutside ? (
                <>
                  <Text className="mb-md mt-xl text-center text-caption font-body text-muted">· · ·</Text>
                  <Row row={meOutside} />
                </>
              ) : null}

              <Text className="mt-3xl text-center text-body-sm font-body text-secondary">
                {me ? `Your position: #${me.rank} · ${me.points} pts` : data.board.final ? "You didn't play in this cycle." : "Play a trivia set to join this cycle."}
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Message({ icon, text }: { icon: "cellphone" | "trophy-outline" | "wifi-off"; text: string }) {
  return (
    <View style={styles.center}>
      <MaterialCommunityIcons name={icon} size={40} color={colors.sand} />
      <Text className="mt-xl text-center font-body text-[15px] leading-[22px] text-secondary">{text}</Text>
    </View>
  );
}

function Row({ row: r }: { row: LeaderboardRow }) {
  return (
    <View style={[styles.row, r.isMe && styles.rowMe]}>
      <Text className="min-w-[24px] text-center font-body-bold text-[15px] text-muted">{r.rank}</Text>
      <View style={styles.rowAvatar}>
        {r.photo ? (
          <Image source={{ uri: r.photo }} style={styles.rowAvatarImg} />
        ) : (
          <Text className="font-display text-[16px] text-primary">{(r.name || "?")[0].toUpperCase()}</Text>
        )}
      </View>
      <Text className={`flex-1 text-label font-body-medium ${r.isMe ? "text-accent" : "text-primary"}`} numberOfLines={1}>
        {r.name}{r.isMe ? " (You)" : ""}
      </Text>
      <Text className="text-title-sm font-display text-accent">{r.points}</Text>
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
  center: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 12 },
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
