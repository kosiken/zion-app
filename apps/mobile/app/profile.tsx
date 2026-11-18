import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, TextInput, Image, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { colors, fonts, radius } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { summary } from "../src/lib/streaks";
import { logOut, setDisplayName } from "../src/lib/auth";
import { useSession } from "../src/lib/session";
import { deleteAccount } from "../src/lib/account";
import type { StreakSummary } from "../src/types";

export default function Profile() {
  const router = useRouter();
  const { user } = useSession();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [saved, setSaved] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    (async () => {
      const p = (await getJSON(KEYS.profile)) || {};
      setName(p.name || "");
      setPhoto(p.photo || null);
      setStat(await summary());
    })();
  }, []);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true, aspect: [1, 1], quality: 0.6,
    });
    if (!res.canceled && res.assets?.length) {
      const uri = res.assets[0].uri;
      setPhoto(uri);
      const p = (await getJSON(KEYS.profile)) || {};
      p.photo = uri;
      await setJSON(KEYS.profile, p);
    }
  };

  const save = async () => {
    if (!user || working) return;
    setWorking(true);
    setAccountError("");
    try {
      await setDisplayName(user, name.trim() || "Friend");
      const p = (await getJSON(KEYS.profile)) || {};
      p.name = name.trim() || "Friend";
      p.photo = photo || null;
      p.id = user.uid;
      await setJSON(KEYS.profile, p);
      setSaved(true);
      setTimeout(() => setSaved(false), 1600);
    } catch {
      setAccountError("Could not save your name. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const signOut = async () => {
    if (working) return;
    setWorking(true);
    setAccountError("");
    try {
      await logOut();
    } catch {
      setAccountError("Could not log out. Please try again.");
      setWorking(false);
    }
  };

  const runDelete = async () => {
    if (!user) return;
    setWorking(true);
    setAccountError("");
    try {
      await deleteAccount(user);
    } catch {
      setAccountError("Could not delete your account. Check your connection and try again.");
      setWorking(false);
    }
  };

  const confirmDelete = () => {
    if (!user || working) return;
    const message =
      "This permanently deletes your account, trivia scores and leaderboard entries, and clears your data on this device. This cannot be undone.";
    if (Platform.OS === "web") {
      if (globalThis.confirm?.(`Delete account?\n\n${message}`)) void runDelete();
      return;
    }
    Alert.alert("Delete account?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => void runDelete() },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1E2F24", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Pressable style={styles.avatar} onPress={pickPhoto}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.avatarImg} />
              ) : (
                <Text className="font-display text-[30px] text-primary">{(name || "Y")[0].toUpperCase()}</Text>
              )}
              <View style={styles.avatarEdit}>
                <MaterialCommunityIcons name="camera" size={12} color={colors.pine} />
              </View>
            </Pressable>
            <Text className="mt-xl text-title font-display text-primary">{name || "Your profile"}</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          <View style={styles.statRow}>
            <Stat label="Streak" value={stat?.current ?? 0} />
            <Stat label="Best" value={stat?.best ?? 0} />
            <Stat label="Points" value={stat?.points ?? 0} />
            <Stat label="Days" value={stat?.totalDays ?? 0} />
          </View>

          <Card style={{ marginTop: 20 }}>
            <Text className="mb-lg text-caption font-body-medium text-secondary">Your name (shown on the leaderboard)</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Ayo S."
              placeholderTextColor={colors.sageDim}
              style={styles.input}
            />
            <View style={{ height: 14 }} />
            <Button title={saved ? "Saved ✓" : "Save"} onPress={save} disabled={working} />
          </Card>

          <Card style={{ marginTop: 20 }}>
            <Text className="mb-lg text-caption font-body-medium text-secondary">Signed in as {user?.email}</Text>
            {accountError ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{accountError}</Text> : null}
            <Button title={working ? "Please wait…" : "Log out"} variant="ghost" onPress={signOut} disabled={working} />
            <Pressable onPress={confirmDelete} disabled={working} style={{ marginTop: 16, alignItems: "center", padding: 8 }}>
              <Text style={{ color: colors.danger, fontFamily: fonts.body }}>Delete account</Text>
            </Pressable>
          </Card>

          <Text className="mt-[18px] text-caption font-body text-muted">
            Your streaks and habit points are stored on your phone. Trivia scores go to the church
            leaderboard with your name and photo each time you finish a set.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.stat}>
      <Text className="font-display text-[22px] text-accent">{value}</Text>
      <Text className="mt-xs text-micro font-body text-secondary">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24, alignItems: "flex-start" },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.lineHi },
  avatarImg: { width: 72, height: 72, borderRadius: 36 },
  avatarEdit: { position: "absolute", bottom: -2, right: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.pine },
  statRow: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  input: { backgroundColor: "rgba(11,20,16,0.6)", borderRadius: radius.md, padding: 14, color: colors.cream, fontFamily: fonts.body, fontSize: 16, borderWidth: 1, borderColor: colors.line },
});
