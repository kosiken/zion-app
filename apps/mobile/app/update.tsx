import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../src/theme";
import { Pill } from "../src/components/ui";
import { loadContent } from "../src/lib/content";
import { prettyDate } from "../src/lib/dates";
import type { Update as UpdateItem } from "../src/types";

export default function Update() {
  const router = useRouter();
  const { i } = useLocalSearchParams<{ i?: string }>();
  const [u, setU] = useState<UpdateItem | null>(null);

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      setU((c.updates || [])[Number(i) || 0]);
    })();
  }, [i]);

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
              <Text className="self-center text-caption font-body text-muted">{prettyDate(u.date)}</Text>
            </View>
            <Text className="text-title-lg font-display text-primary">{u.title}</Text>
          </SafeAreaView>
        </LinearGradient>
        <View style={{ padding: 22 }}>
          {String(u.body || "").split("\n").filter(Boolean).map((p, idx) => (
            <Text key={idx} className="mb-3xl text-reading font-body text-primary">{p}</Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 22, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
});
