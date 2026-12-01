import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, fonts, radius, themed } from "../src/theme";
import { Pill } from "../src/components/ui";
import { loadContent } from "../src/lib/content";
import { prettyDate } from "../src/lib/dates";
import type { UpdateItem } from "../src/types";

export default function Update() {
  const router = useRouter();
  const { i, id } = useLocalSearchParams<{ i?: string; id?: string }>();
  const [u, setU] = useState<UpdateItem | null>(null);

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      const list = c.updates || [];
      setU((id && list.find((x) => x.id === id)) || list[Number(i) || 0] || null);
    })();
  }, [i, id]);

  if (!u) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1C2E23", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              <Pill>{u.category || "News"}</Pill>
              <Text style={styles.date}>{prettyDate(u.date)}</Text>
            </View>
            <Text style={styles.title}>{u.title}</Text>
          </SafeAreaView>
        </LinearGradient>
        <View style={{ padding: 22 }}>
          {/^https?:/.test(u.image || "") && (
            <Image source={{ uri: u.image }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors />
          )}
          {String(u.body || "").split("\n").filter(Boolean).map((p, idx) => (
            <Text key={idx} style={styles.para}>{p}</Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  header: { paddingHorizontal: 22, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  date: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, alignSelf: "center" },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.cream, lineHeight: 32 },
  image: { width: "100%", aspectRatio: 16 / 10, borderRadius: radius.lg, marginBottom: 20, backgroundColor: colors.card },
  para: { fontFamily: fonts.body, fontSize: 16, color: colors.cream, lineHeight: 26, marginBottom: 16 },
}));
