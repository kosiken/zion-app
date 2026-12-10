import { useEffect, useState } from "react";
import { Backdrop, PHOTOS } from "../src/components/PhotoHero";
import { View, Text, StyleSheet, Pressable, TextInput, Image, KeyboardAvoidingView, Platform } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, themed } from "../src/theme";
import { Button, ZionMark } from "../src/components/ui";
import { rescheduleAll } from "../src/lib/notify";
import { postActivity, registerPushToken, publishAvatar } from "../src/lib/community";
import { CHURCH } from "../src/config";
import { getJSON, KEYS } from "../src/lib/storage";
import { useAuth } from "../src/lib/AuthContext";
import type { LocalProfile } from "../src/lib/profile";

export default function Onboarding() {
  const { completeOnboarding } = useAuth();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  // Pre-fill the name captured at sign-up (identity is the Firebase UID,
  // already set in KEYS.profile by syncProfileOnAuth).
  useEffect(() => {
    (async () => {
      const p = (await getJSON<LocalProfile>(KEYS.profile)) || {};
      if (p.name && p.name !== "Friend") setName(p.name);
      if (p.photo) setPhoto(p.photo);
    })();
  }, []);

  const pickPhoto = async () => {
    Haptics.selectionAsync();
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!res.canceled && res.assets?.length) {
      setPhoto(res.assets[0].uri);
    }
  };

  const finish = async () => {
    // Identity is the Firebase UID (set at sign-in). We only confirm the
    // display name and keep the photo LOCAL (never synced to Firestore).
    await completeOnboarding({ name: name.trim() || "Friend", photo: photo || null });
    // Ask for notification permission here, with context, so the 6 AM
    // devotional and prayer alarms work from day one.
    rescheduleAll({ prompt: true })
      .then(() => registerPushToken())
      .catch(() => {});
    postActivity("joined").catch(() => {});
    publishAvatar(photo, name.trim()).catch(() => {});
    // The session is now "ready"; the root layout moves to the app.
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <Backdrop source={PHOTOS.welcome}>
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
              <ZionMark />
              <Text style={styles.eyebrow}>Welcome to {CHURCH.short}</Text>
              <Text style={styles.title}>Let's get{"\n"}acquainted.</Text>
              <Text style={styles.sub}>
                So we can greet you by name and cheer you on. Your name syncs to your
                account; your photo stays on this phone.
              </Text>

              <Pressable onPress={pickPhoto} style={styles.photoWrap}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.photo} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <MaterialCommunityIcons name="camera-plus" size={30} color={colors.sand} />
                  </View>
                )}
                <View style={styles.photoBadge}>
                  <MaterialCommunityIcons name="pencil" size={13} color={colors.pine} />
                </View>
              </Pressable>
              <Text style={styles.photoHint}>Add a profile picture (optional)</Text>

              <View style={styles.field}>
                <Text style={styles.label}>What should we call you?</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Ayo Shobowale"
                  placeholderTextColor={colors.sageDim}
                  style={styles.input}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={finish}
                />
              </View>

              <View style={{ flex: 1 }} />
              <Button title="Enter Zion  ✦" onPress={finish} disabled={!name.trim()} />
              <Text style={styles.verse}>"{CHURCH.vision}"</Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Backdrop>
    </View>
  );
}

const styles = themed(() => ({
  wrap: { flexGrow: 1, padding: 28, paddingTop: 210 },
  eyebrow: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2.5, textTransform: "uppercase", color: colors.sand },
  title: { fontFamily: fonts.display, fontSize: 38, color: colors.cream, marginTop: 10, lineHeight: 42 },
  sub: { fontFamily: fonts.body, fontSize: 15, color: colors.sage, marginTop: 12, lineHeight: 22 },
  photoWrap: { alignSelf: "center", marginTop: 40, marginBottom: 10 },
  photo: { width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: colors.lineHi },
  photoPlaceholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(233,206,159,0.08)", borderWidth: 2, borderColor: colors.lineHi, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
  photoBadge: { position: "absolute", bottom: 4, right: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.pine },
  photoHint: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, textAlign: "center", marginBottom: 30 },
  field: { marginTop: 10 },
  label: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sage, marginBottom: 10 },
  input: { backgroundColor: "rgba(11,20,16,0.6)", borderRadius: radius.md, padding: 16, color: colors.cream, fontFamily: fonts.body, fontSize: 17, borderWidth: 1, borderColor: colors.line },
  verse: { fontFamily: fonts.displayItalic, fontSize: 14, color: colors.sand, textAlign: "center", marginTop: 20 },
}));
