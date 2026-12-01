import { useState } from "react";
import { Backdrop, PHOTOS } from "../../src/components/PhotoHero";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors } from "../../src/theme";
import { Button, ZionMark } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { signUp, friendlyAuthError } from "../../src/lib/auth";

export default function SignUp() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    setError("");
    if (!name.trim()) return setError("Please tell us your name.");
    if (!email.trim()) return setError("Please enter your email.");
    if (password.length < 6)
      return setError("Please choose a password of at least 6 characters.");

    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await signUp({ email, password, name });
      // Root navigator routes to onboarding (photo step) once signed in.
    } catch (e) {
      setError(friendlyAuthError(e));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <Backdrop source={PHOTOS.welcome}>
        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerClassName="grow p-7xl"
              contentContainerStyle={{ paddingTop: 230 }}
              keyboardShouldPersistTaps="handled"
            >
              <ZionMark />
              <Text className="font-body-medium text-[11px] tracking-[2.5px] uppercase text-sand">
                Join {CHURCH.short}
              </Text>
              <Text className="font-display text-[38px] leading-[42px] text-cream mt-lg">
                Create your{"\n"}account.
              </Text>
              <Text className="font-body text-[15px] leading-[22px] text-sage mt-xl">
                Your progress and leaderboard spot follow you across devices.
              </Text>

              <View className="mt-8xl gap-5xl">
                <View>
                  <Text className="font-body-medium text-[12px] text-sage mb-lg">Name</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Ayo Shobowale"
                    placeholderTextColor={colors.sageDim}
                    autoCapitalize="words"
                    className="bg-[rgba(11,20,16,0.6)] rounded-control p-3xl text-cream font-body text-[17px] border border-border"
                  />
                </View>

                <View>
                  <Text className="font-body-medium text-[12px] text-sage mb-lg">Email</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={colors.sageDim}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    className="bg-[rgba(11,20,16,0.6)] rounded-control p-3xl text-cream font-body text-[17px] border border-border"
                  />
                </View>

                <View>
                  <Text className="font-body-medium text-[12px] text-sage mb-lg">
                    Password
                  </Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.sageDim}
                    secureTextEntry
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    className="bg-[rgba(11,20,16,0.6)] rounded-control p-3xl text-cream font-body text-[17px] border border-border"
                  />
                </View>
              </View>

              {error ? (
                <Text className="font-body text-[14px] text-danger mt-5xl leading-[20px]">
                  {error}
                </Text>
              ) : null}

              <View className="h-8xl" />
              <Button
                title={busy ? "Creating account…" : "Create account  ✦"}
                onPress={submit}
                disabled={busy}
              />

              <Pressable
                onPress={() => router.replace("/(auth)/sign-in")}
                className="mt-6xl items-center"
              >
                <Text className="font-body text-[14px] text-sage">
                  Already have an account?{"  "}
                  <Text className="font-body-medium text-sand">Sign in</Text>
                </Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Backdrop>
    </View>
  );
}
