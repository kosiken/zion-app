import { useState } from "react";
import { Backdrop, PHOTOS } from "../../src/components/PhotoHero";
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { ScrollView } from "../../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors } from "../../src/theme";
import { Button, ZionMark } from "../../src/components/ui";
import { CHURCH } from "../../src/config";
import { signIn, resetPassword, friendlyAuthError } from "../../src/lib/auth";

export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await signIn({ email, password });
      // Root navigator handles redirect once auth state changes.
    } catch (e) {
      setError(friendlyAuthError(e));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email.trim()) {
      setError("Enter your email above first, then tap “Forgot password”.");
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert(
        "Check your email",
        `We sent a password reset link to ${email.trim()}.`
      );
    } catch (e) {
      setError(friendlyAuthError(e));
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
                Welcome back to {CHURCH.short}
              </Text>
              <Text className="font-display text-[38px] leading-[42px] text-cream mt-lg">
                Sign in.
              </Text>
              <Text className="font-body text-[15px] leading-[22px] text-sage mt-xl">
                Pick up your streak and climb the leaderboard.
              </Text>

              <View className="mt-9xl gap-5xl">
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
                  <Text className="font-body-medium text-[12px] text-sage mb-lg">Password</Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    placeholderTextColor={colors.sageDim}
                    secureTextEntry
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    className="bg-[rgba(11,20,16,0.6)] rounded-control p-3xl text-cream font-body text-[17px] border border-border"
                  />
                </View>

                <Pressable onPress={forgot} className="self-end">
                  <Text className="font-body-medium text-[13px] text-sand">Forgot password?</Text>
                </Pressable>
              </View>

              {error ? (
                <Text className="font-body text-[14px] text-danger mt-5xl leading-[20px]">
                  {error}
                </Text>
              ) : null}

              <View className="h-9xl" />
              <Button
                title={busy ? "Signing in…" : "Sign in  ✦"}
                onPress={submit}
                disabled={busy}
              />

              <Pressable
                onPress={() => router.replace("/(auth)/sign-up")}
                className="mt-6xl items-center"
              >
                <Text className="font-body text-[14px] text-sage">
                  New here?{"  "}
                  <Text className="font-body-medium text-sand">Create an account</Text>
                </Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Backdrop>
    </View>
  );
}
