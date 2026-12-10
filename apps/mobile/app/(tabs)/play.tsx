import { useState, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, themed } from "../../src/theme";
import { Card, Eyebrow, Button, Pill } from "../../src/components/ui";
import { getJSON, KEYS } from "../../src/lib/storage";
import { summary } from "../../src/lib/streaks";

export default function Play() {
  const router = useRouter();
  const [high, setHigh] = useState(0);
  const [points, setPoints] = useState(0);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setHigh((await getJSON(KEYS.gameHigh)) || 0);
        setPoints((await summary()).points);
      })();
    }, [])
  );

  return (
    <View className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={["#2E2558", "#141026"]}
          style={{ borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}
          className="px-4xl pt-sm pb-5xl"
        >
          <SafeAreaView edges={["top"]}>
            <View className="px-3xl">    <Eyebrow style={{ color: "#E9CE9F" }}>Word Games</Eyebrow>
              <Text className="font-display text-[26px] leading-[30px] text-cream mt-md">
                Play your way{"\n"}into the Word.
              </Text>
              <View className="flex-row gap-lg mt-[18px]">
                <View className="flex-row items-center gap-sm bg-[rgba(255,255,255,0.06)] py-md px-2xl rounded-pill">
                  <MaterialCommunityIcons name="star-four-points" size={16} color={colors.sand} />
                  <Text className="font-body-medium text-[13px] text-cream">{points} pts</Text>
                </View>
                <View className="flex-row items-center gap-sm bg-[rgba(255,255,255,0.06)] py-md px-2xl rounded-pill">
                  <MaterialCommunityIcons name="trophy-variant" size={16} color={colors.sand} />
                  <Text className="font-body-medium text-[13px] text-cream">Best: {high}</Text>
                </View>
              </View></View>
          </SafeAreaView>
        </LinearGradient>

        <View className="p-4xl">
          {/* Bible Trivia */}
          <Pressable onPress={() => router.push("/game")} style={({ pressed }) => [styles.gameCard, pressed && { transform: [{ scale: 0.98 }] }]}>
            <LinearGradient colors={["#5B4A9E", "#2E2558"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gameInner}>
              <MaterialCommunityIcons name="head-question" size={120} color="rgba(255,255,255,0.07)" style={styles.gameWatermark} />
              <View style={styles.gameTag}><Text style={styles.gameTagText}>Live now</Text></View>
              <Text style={styles.gameTitle}>Bible Trivia{"\n"}Challenge</Text>
              <Text style={styles.gameSub}>10 questions against the clock. Earn up to 30 leaderboard points a day from games.</Text>
              <View style={styles.gameBtn}><Text style={[styles.gameBtnText, { color: "#2E2558" }]}>Play now  ▶</Text></View>
            </LinearGradient>
          </Pressable>

          {/* Verse Puzzle */}
          <Pressable onPress={() => router.push("/puzzle")} style={({ pressed }) => [styles.gameCard, pressed && { transform: [{ scale: 0.98 }] }]}>
            <LinearGradient colors={["#2F8C83", "#164A45"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gameInner}>
              <MaterialCommunityIcons name="puzzle" size={120} color="rgba(255,255,255,0.07)" style={styles.gameWatermark} />
              <View style={styles.gameTag}><Text style={styles.gameTagText}>3 verses</Text></View>
              <Text style={styles.gameTitle}>Verse Puzzle</Text>
              <Text style={styles.gameSub}>Put the scripture back in order, word by word. Hide the Word in your heart.</Text>
              <View style={styles.gameBtn}><Text style={[styles.gameBtnText, { color: "#164A45" }]}>Start puzzle  ▶</Text></View>
            </LinearGradient>
          </Pressable>

          <Card className="bg-[rgba(233,206,159,0.06)] border-[rgba(233,206,159,0.2)]">
            <Text className="font-display-italic text-[14px] leading-[21px] text-cream text-center">
              "Study to show yourself approved unto God." — 2 Timothy 2:15
            </Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  gameCard: { borderRadius: 26, overflow: "hidden", marginBottom: 16 },
  gameInner: { padding: 22, minHeight: 210, justifyContent: "flex-end" },
  gameWatermark: { position: "absolute", right: -12, top: -10 },
  gameTag: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 100, paddingVertical: 5, paddingHorizontal: 11, marginBottom: 14 },
  gameTagText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: "#FFFFFF" },
  gameTitle: { fontFamily: "Fraunces_600SemiBold", fontSize: 28, lineHeight: 32, color: "#FFFFFF" },
  gameSub: { fontFamily: "SpaceGrotesk_400Regular", fontSize: 13.5, lineHeight: 20, color: "rgba(255,255,255,0.82)", marginTop: 8 },
  gameBtn: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderRadius: 100, paddingVertical: 11, paddingHorizontal: 18, marginTop: 16 },
  gameBtnText: { fontFamily: "SpaceGrotesk_500Medium", fontSize: 14 },
}));
