import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "../src/theme";
import { Pill, Button } from "../src/components/ui";
import { loadContent } from "../src/lib/content";
import { prettyDate } from "../src/lib/dates";
import type { IconName, Update as UpdateItem } from "../src/types";

// Label and icon for the update's link, so Instagram/YouTube posts read as such.
function linkTarget(url: string): { label: string; icon: IconName } {
  const host = url.replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
  if (host.endsWith("instagram.com")) return { label: "View on Instagram", icon: "instagram" };
  if (host.endsWith("youtube.com") || host === "youtu.be") return { label: "Watch on YouTube", icon: "youtube" };
  return { label: "Open link", icon: "open-in-new" };
}

export default function Update() {
  const router = useRouter();
  const { i, id } = useLocalSearchParams<{ i?: string; id?: string }>();
  const [u, setU] = useState<UpdateItem | null>(null);

  useEffect(() => {
    (async () => {
      const c = await loadContent();
      const list = c.updates || [];
      setU((id ? list.find((x) => x.id === id) : list[Number(i) || 0]) ?? null);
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
              <Text className="self-center text-caption font-body text-muted">{prettyDate(u.date)}</Text>
            </View>
            <Text className="text-title-lg font-display text-primary">{u.title}</Text>
          </SafeAreaView>
        </LinearGradient>
        <View style={{ padding: 22 }}>
          {String(u.body || "").split("\n").filter(Boolean).map((p, idx) => (
            <Text key={idx} className="mb-3xl text-reading font-body text-primary">{p}</Text>
          ))}
          {!!u.link && (
            <Button
              className="mt-md"
              title={linkTarget(u.link).label}
              icon={<MaterialCommunityIcons name={linkTarget(u.link).icon} size={18} color={colors.pine} />}
              // Linking hands Instagram/YouTube links to their apps when installed.
              onPress={() => Linking.openURL(u.link ?? "").catch(() => {})}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 22, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
});
