import { useState, useCallback } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../../src/theme";
import { Card, Eyebrow, Pill } from "../../src/components/ui";
import { getJSON, KEYS } from "../../src/lib/storage";
import { summary } from "../../src/lib/streaks";
import { loadMyResults, loadTriviaSets } from "../../src/lib/trivia";
import type { SetResult, TriviaSet } from "../../src/types";

export default function Play() {
  const router = useRouter();
  const [high, setHigh] = useState(0);
  const [points, setPoints] = useState(0);
  const [sets, setSets] = useState<TriviaSet[] | null>(null);
  const [results, setResults] = useState<Record<string, SetResult>>({});

  const openSet = (set: TriviaSet) =>
    router.push({ pathname: "/game", params: { setId: set.id, title: set.title, retryable: set.retryable ? "1" : "0" } });

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setHigh((await getJSON(KEYS.gameHigh)) || 0);
        setPoints((await summary()).points);
      })();
      let active = true;
      loadTriviaSets().then((list) => {
        if (active) setSets(list);
      });
      loadMyResults().then(
        (mine) => { if (active) setResults(mine); },
        () => { /* offline: no played state; the game screen + server still guard */ },
      );
      return () => { active = false; };
    }, [])
  );

  return (
    <View className="flex-1 bg-background">
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={["#1A2C21", colors.pine]}
          style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}
        >
          <SafeAreaView edges={["top"]}>
            <Eyebrow>Play & grow</Eyebrow>
            <Text className="mt-md font-display text-[26px] leading-[30px] text-primary">
              Sharpen your{"\n"}knowledge of the Word.
            </Text>
            <View className="mt-4xl flex-row gap-lg">
              <View className="flex-row items-center gap-sm rounded-pill bg-white/5 px-2xl py-md">
                <MaterialCommunityIcons name="star-four-points" size={16} color={colors.sand} />
                <Text className="font-body-medium text-[13px] text-primary">{points} pts</Text>
              </View>
              <View className="flex-row items-center gap-sm rounded-pill bg-white/5 px-2xl py-md">
                <MaterialCommunityIcons name="trophy-variant" size={16} color={colors.sand} />
                <Text className="font-body-medium text-[13px] text-primary">Best: {high}</Text>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View className="p-4xl">
          <Card elevated className="mb-3xl">
            <View className="mb-2xl h-10xl w-10xl items-center justify-center rounded-[18px] bg-sand/10">
              <MaterialCommunityIcons name="head-question" size={34} color={colors.sand} />
            </View>
            <Pill>Live now</Pill>
            <Text className="mt-lg font-display text-[24px] text-primary">Bible Trivia Challenge</Text>
            <Text className="mt-md font-body text-[14px] leading-[21px] text-secondary">
              Pick a set. 10 questions against the clock. Score well to climb this cycle's leaderboard.
            </Text>
          </Card>

          {sets === null ? (
            <View className="mb-3xl items-center py-4xl">
              <ActivityIndicator color={colors.sand} />
              <Text className="mt-md font-body text-[13px] text-secondary">Loading sets…</Text>
            </View>
          ) : (
            sets.map((set) => {
              const result = results[set.id];
              const played = !!result && result.attempts > 0;
              const locked = played && !set.retryable;
              const sub = locked
                ? `Completed · ${result.bestScore}/${result.bestTotal}`
                : played
                  ? `Best ${result.bestScore}/${result.bestTotal} · Play again`
                  : !set.retryable
                    ? "One try"
                    : null;
              return (
                <Card key={set.id} onPress={locked ? undefined : () => openSet(set)} className={`mb-xl ${locked ? "opacity-60" : ""}`}>
                  <View className="flex-row items-center">
                    <View className="h-10xl w-10xl items-center justify-center rounded-[18px] bg-sand/10">
                      <MaterialCommunityIcons name="cards-outline" size={26} color={colors.sand} />
                    </View>
                    <View className="ml-2xl flex-1">
                      <Text className="font-display text-[18px] text-primary" numberOfLines={2}>{set.title}</Text>
                      {sub ? <Text className="mt-xxs font-body text-[13px] text-secondary">{sub}</Text> : null}
                    </View>
                    <MaterialCommunityIcons name={locked ? "check-circle" : "play-circle"} size={30} color={colors.sand} />
                  </View>
                </Card>
              );
            })
          )}

          <View className="h-xl" />
          <Card className="mb-3xl opacity-90">
            <View className="flex-row items-center">
              <View className="h-10xl w-10xl items-center justify-center rounded-[18px] bg-sage/10">
                <MaterialCommunityIcons name="puzzle" size={26} color={colors.sage} />
              </View>
              <View className="ml-2xl flex-1">
                <Text className="font-display text-[18px] text-primary">Verse Puzzle</Text>
                <Text className="mt-xxs font-body text-[13px] text-secondary">Unscramble the scripture. Coming soon.</Text>
              </View>
              <Pill tone="sage">Soon</Pill>
            </View>
          </Card>

          <Card className="border-sand/20 bg-sand/5">
            <Text className="text-center font-display-italic text-[14px] leading-[21px] text-primary">
              "Study to show yourself approved unto God." — 2 Timothy 2:15
            </Text>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
