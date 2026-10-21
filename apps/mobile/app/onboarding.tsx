import { useState } from "react";
import { View, Text, StyleSheet, Pressable, TextInput, Image, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius } from "../src/theme";
import { Button } from "../src/components/ui";
import { CHURCH } from "../src/config";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { setDisplayName } from "../src/lib/auth";
import { useSession } from "../src/lib/session";

export default function Onboarding() {
  const { user, setOnboarded } = useSession();
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pickPhoto = async () => {
    Haptics.selectionAsync();
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!res.canceled && res.assets?.length) {
      setPhoto(res.assets[0].uri);
    }
  };

  const finish = async () => {
    if (!user || saving || !name.trim()) return;
    setSaving(true);
    setError("");
    try {
      await setDisplayName(user, name.trim());
      const profile = (await getJSON(KEYS.profile)) || {};
      profile.name = name.trim();
      profile.photo = photo || null;
      profile.id = user.uid;
      await setJSON(KEYS.profile, profile);
      await setJSON(KEYS.onboarded, true);
      setOnboarded(true);
    } catch {
      setError("Could not save your name. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <LinearGradient colors={["#1C2E23", colors.pine]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
              <Text className="text-eyebrow font-body-medium uppercase text-accent">Welcome to {CHURCH.short}</Text>
              <Text className="mt-lg font-display text-[38px] leading-[42px] text-primary">Let's get{"\n"}acquainted.</Text>
              <Text className="mt-xl font-body text-[15px] leading-[22px] text-secondary">
                So we can greet you by name and cheer you on. Your name is saved to your account; your photo stays on this phone.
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
              <Text className="mb-[30px] text-center text-caption font-body text-muted">Add a profile picture (optional)</Text>

              <View style={styles.field}>
                <Text className="mb-lg text-caption font-body-medium text-secondary">What should we call you?</Text>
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
              {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}
              <Button title={saving ? "Saving…" : "Enter Zion  ✦"} onPress={finish} disabled={!name.trim() || saving} />
              <Text className="mt-4xl text-center font-display-italic text-[14px] text-accent">"{CHURCH.vision}"</Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, padding: 28, paddingTop: 40 },
  photoWrap: { alignSelf: "center", marginTop: 40, marginBottom: 10 },
  photo: { width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: colors.lineHi },
  photoPlaceholder: { width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(233,206,159,0.08)", borderWidth: 2, borderColor: colors.lineHi, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
  photoBadge: { position: "absolute", bottom: 4, right: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.pine },
  field: { marginTop: 10 },
  input: { backgroundColor: "rgba(11,20,16,0.6)", borderRadius: radius.md, padding: 16, color: colors.cream, fontFamily: fonts.body, fontSize: 17, borderWidth: 1, borderColor: colors.line },
});
