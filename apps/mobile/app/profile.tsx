import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, TextInput, Image } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { colors, fonts, radius, themed } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { summary } from "../src/lib/streaks";
import { syncMyScore } from "../src/lib/leaderboard";
import { updateDisplayName } from "../src/lib/profile";
import { currentUser, deleteAccount, friendlyAuthError } from "../src/lib/auth";
import { confirm } from "../src/lib/confirm";
import { useAuth } from "../src/lib/AuthContext";
import { useTheme } from "../src/lib/ThemeContext";
import { publishAvatar } from "../src/lib/community";
import type { LocalProfile } from "../src/lib/profile";
import type { StreakSummary } from "../src/lib/streaks";
import type { ThemeMode } from "../src/theme";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export default function Profile() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { mode, setMode } = useTheme();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [stat, setStat] = useState<StreakSummary | null>(null);
  const [saved, setSaved] = useState(false);
  const [email, setEmail] = useState("");
  // Account deletion (required by the App Store and Google Play).
  const [deleting, setDeleting] = useState(false);
  const [delPassword, setDelPassword] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");

  const confirmDelete = async () => {
    if (!delPassword) return setDelError("Enter your password to confirm.");
    setDelBusy(true);
    setDelError("");
    try {
      await deleteAccount(delPassword);
      router.replace("/(auth)/sign-in");
    } catch (e) {
      const err = e as { code?: string; message?: string } | null | undefined;
      setDelError(err?.code ? friendlyAuthError(e) : err?.message || "Couldn't delete your account. Try again.");
    }
    setDelBusy(false);
  };

  useEffect(() => {
    (async () => {
      const p = (await getJSON<LocalProfile>(KEYS.profile)) || {};
      setName(p.name || "");
      setPhoto(p.photo || null);
      setEmail(currentUser()?.email || p.email || "");
      setStat(await summary());
    })();
  }, []);

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true, aspect: [1, 1], quality: 0.6,
    });
    if (!res.canceled && res.assets?.length) {
      const uri = res.assets[0].uri;
      setPhoto(uri);
      const p = (await getJSON<LocalProfile>(KEYS.profile)) || {};
      p.photo = uri;
      await setJSON(KEYS.profile, p);
      publishAvatar(uri, p.name || "Friend").catch(() => {});
    }
  };

  const save = async () => {
    // Identity stays the Firebase UID (set at sign-in). Persist the display
    // name to Firestore + local cache, keep the photo local only.
    await updateDisplayName(name.trim() || "Friend");
    const p = (await getJSON<LocalProfile>(KEYS.profile)) || {};
    p.photo = photo || null;
    await setJSON(KEYS.profile, p);
    setSaved(true);
    syncMyScore();
    publishAvatar(photo, name.trim() || "Friend").catch(() => {});
    setTimeout(() => setSaved(false), 1600);
  };

  const doSignOut = async () => {
    const ok = await confirm({
      title: "Sign out?",
      message: "You can sign back in anytime to pick up your streak.",
      confirmText: "Sign out",
      destructive: true,
    });
    if (!ok) return;
    await signOut();
    // Root navigator routes to the auth stack on state change.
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
                <Text style={styles.avatarInitial}>{(name || "Y")[0].toUpperCase()}</Text>
              )}
              <View style={styles.avatarEdit}>
                <MaterialCommunityIcons name="camera" size={12} color={colors.pine} />
              </View>
            </Pressable>
            <Text style={styles.title}>{name || "Your profile"}</Text>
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
            <Text style={styles.label}>Your name (shown on the leaderboard)</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Ayo S."
              placeholderTextColor={colors.sageDim}
              style={styles.input}
            />
            <View style={{ height: 14 }} />
            <Button title={saved ? "Saved ✓" : "Save"} onPress={save} />
          </Card>

          {email ? (
            <Card style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
              <MaterialCommunityIcons name="email-outline" size={18} color={colors.sage} />
              <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.cream, flex: 1 }}>
                {email}
              </Text>
            </Card>
          ) : null}

          <Text style={styles.note}>
            Your name and score sync to your account, so your leaderboard spot follows you across
            devices. Your photo stays on this phone.
          </Text>

          <Card style={{ marginTop: 16 }}>
            <Text style={styles.label}>Appearance</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {([["dark", "Night shade", "weather-night"], ["light", "Zion gold", "white-balance-sunny"]] as const satisfies readonly (readonly [ThemeMode, string, IconName])[]).map(([m, label, icon]) => (
                <Pressable key={m} onPress={() => setMode(m)} style={[styles.modeBtn, mode === m && styles.modeOn]}>
                  <MaterialCommunityIcons name={icon} size={18} color={mode === m ? colors.onAccent : colors.sand} />
                  <Text style={[styles.modeText, mode === m && { color: colors.onAccent }]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </Card>

          <Pressable onPress={doSignOut} style={styles.signOut}>
            <MaterialCommunityIcons name="logout" size={18} color={colors.danger} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>

          {!deleting ? (
            <Pressable onPress={() => setDeleting(true)} style={styles.deleteLink}>
              <Text style={styles.deleteLinkText}>Delete my account</Text>
            </Pressable>
          ) : (
            <Card style={styles.deleteCard}>
              <Text style={styles.deleteTitle}>Delete your account?</Text>
              <Text style={styles.deleteBody}>
                This permanently removes your account, streaks, points, leaderboard spot, journal, sermon notes, Bible
                highlights and your posts in Your Tribe. It can't be undone.
              </Text>
              <TextInput
                value={delPassword}
                onChangeText={setDelPassword}
                placeholder="Your password"
                placeholderTextColor={colors.sageDim}
                secureTextEntry
                autoCapitalize="none"
                style={[styles.input, { marginTop: 12 }]}
              />
              {!!delError && <Text style={styles.deleteError}>{delError}</Text>}
              <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                <Button title="Cancel" variant="ghost" onPress={() => { setDeleting(false); setDelPassword(""); setDelError(""); }} style={{ flex: 1 }} />
                <Pressable onPress={confirmDelete} disabled={delBusy} style={[styles.deleteBtn, delBusy && { opacity: 0.6 }]}>
                  <Text style={styles.deleteBtnText}>{delBusy ? "Deleting…" : "Delete forever"}</Text>
                </Pressable>
              </View>
            </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

interface StatProps {
  label: string;
  value: React.ReactNode;
}
function Stat({ label, value }: StatProps) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = themed(() => ({
  modeBtn: { flex: 1, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 100, borderWidth: 1, borderColor: colors.lineHi },
  modeOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  modeText: { fontFamily: fonts.bodyMed, fontSize: 14, color: colors.cream },
  deleteLink: { alignSelf: "center", marginTop: 18, padding: 8 },
  deleteLinkText: { fontFamily: fonts.body, fontSize: 13, color: colors.sageDim, textDecorationLine: "underline" },
  deleteCard: { marginTop: 18, borderColor: "rgba(224,138,122,0.4)" },
  deleteTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.cream },
  deleteBody: { fontFamily: fonts.body, fontSize: 13, color: colors.sage, lineHeight: 19, marginTop: 6 },
  deleteError: { fontFamily: fonts.body, fontSize: 12.5, color: colors.danger, marginTop: 8 },
  deleteBtn: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: colors.danger, paddingVertical: 14 },
  deleteBtnText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.pine },
  header: { paddingHorizontal: 20, paddingBottom: 24, alignItems: "flex-start" },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 14 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.forest, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.lineHi },
  avatarImg: { width: 72, height: 72, borderRadius: 36 },
  avatarEdit: { position: "absolute", bottom: -2, right: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.pine },
  avatarInitial: { fontFamily: fonts.display, fontSize: 30, color: colors.cream },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.cream, marginTop: 12 },
  statRow: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.line },
  statVal: { fontFamily: fonts.display, fontSize: 22, color: colors.sand },
  statLabel: { fontFamily: fonts.body, fontSize: 10, color: colors.sage, marginTop: 4 },
  label: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sage, marginBottom: 10 },
  input: { backgroundColor: "rgba(11,20,16,0.6)", borderRadius: radius.md, padding: 14, color: colors.cream, fontFamily: fonts.body, fontSize: 16, borderWidth: 1, borderColor: colors.line },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, lineHeight: 18, marginTop: 18 },
  signOut: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 24, paddingVertical: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: "rgba(224,138,122,0.4)" },
  signOutText: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.danger },
}));
