import { useState, useCallback } from "react";
import { View, Text, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../../src/theme";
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
          <Card onPress={() => router.push("/game")} elevated className="mb-3xl">
            <View className="mb-2xl h-10xl w-10xl items-center justify-center rounded-[18px] bg-sand/10">
              <MaterialCommunityIcons name="head-question" size={34} color={colors.sand} />
            </View>
            <Pill>Live now</Pill>
            <Text className="mt-lg font-display text-[24px] text-primary">Bible Trivia Challenge</Text>
            <Text className="mt-md font-body text-[14px] leading-[21px] text-secondary">
              10 questions against the clock. Earn points, protect your streak, and climb the leaderboard.
            </Text>
            <View className="h-2xl" />
            <Button title="Play now  ▶" onPress={() => router.push("/game")} />
          </Card>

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
