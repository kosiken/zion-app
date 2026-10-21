import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";
import { authSupported, logIn, resetPassword, signUp } from "../src/lib/auth";

const StyledSafeAreaView = withUniwind(SafeAreaView);

const messages: Partial<Record<string, string>> = {
  "auth/email-already-in-use": "That email already has an account. Log in instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/weak-password": "Choose a stronger password.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/network-request-failed": "Check your connection and try again.",
  "auth/operation-not-allowed": "Email sign-in needs to be enabled in Firebase Console.",
};

function errorCode(cause: unknown): string {
  if (typeof cause === "object" && cause !== null && "code" in cause && typeof cause.code === "string") return cause.code;
  return "";
}

export default function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const switchMode = () => {
    setMode(mode === "login" ? "signup" : "login");
    setMessage("");
    setError(false);
    setPassword("");
  };

  const submit = async () => {
    if (busy || !authSupported) return;
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setMessage("Enter a valid email address.");
      setError(true);
      return;
    }
    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      setError(true);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") await signUp(address, password);
      else await logIn(address, password);
    } catch (cause) {
      setMessage(messages[errorCode(cause)] || "Sign-in failed. Please try again.");
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    if (busy || !authSupported) return;
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setMessage("Enter your email address first.");
      setError(true);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await resetPassword(address);
      setMessage("If that email has an account, a reset link is on its way.");
      setError(false);
    } catch (cause) {
      setMessage(messages[errorCode(cause)] || "Could not send a reset link. Try again.");
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <StyledSafeAreaView className="flex-1">
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerClassName="grow justify-center px-4xl py-8xl" keyboardShouldPersistTaps="handled">
            <Text className="font-body-medium text-[11px] uppercase tracking-[2.5px] text-accent">Zion · The City of God</Text>
            <Text className="mt-2xl font-display text-[34px] leading-[40px] text-primary">{mode === "login" ? "Welcome back." : "Join the family."}</Text>
            <Text className="mt-xl font-body text-[15px] leading-[23px] text-secondary">
              {mode === "login" ? "Log in to keep growing with us." : "Create an account, then tell us a little about yourself."}
            </Text>

            {!authSupported ? (
              <View className="mt-5xl rounded-card border border-sage/15 bg-surface p-4xl">
                <Text className="font-body text-[14px] leading-[22px] text-primary">Firebase web config missing — set EXPO_PUBLIC_FIREBASE_* in apps/mobile/.env.local.</Text>
              </View>
            ) : (
              <View className="mt-7xl">
                <Text className="mb-md font-body-medium text-[13px] text-secondary">Email address</Text>
                <TextInput
                  className="rounded-control border border-sage/15 bg-surface px-3xl py-2xl font-body text-[16px] text-primary"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColorClassName="accent-muted"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  autoComplete="email"
                  editable={!busy}
                />
                <Text className="mb-md mt-4xl font-body-medium text-[13px] text-secondary">Password</Text>
                <TextInput
                  className="rounded-control border border-sage/15 bg-surface px-3xl py-2xl font-body text-[16px] text-primary"
                  value={password}
                  onChangeText={setPassword}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                  placeholderTextColorClassName="accent-muted"
                  secureTextEntry
                  textContentType={mode === "signup" ? "newPassword" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  editable={!busy}
                  onSubmitEditing={submit}
                />
                {message ? (
                  <Text accessibilityRole="alert" className={`mt-3xl font-body text-[13px] leading-[19px] ${error ? "text-danger" : "text-success"}`}>
                    {message}
                  </Text>
                ) : null}
                <Pressable
                  onPress={submit}
                  disabled={busy}
                  accessibilityRole="button"
                  className={`mt-5xl items-center rounded-pill bg-accent px-5xl py-3xl ${busy ? "opacity-50" : ""}`}
                >
                  <Text className="font-body-medium text-[15px] text-pine">
                    {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
                  </Text>
                </Pressable>
                {mode === "login" ? (
                  <Pressable onPress={forgotPassword} accessibilityRole="button" disabled={busy} className="mt-md items-center py-lg">
                    <Text className="font-body-medium text-[14px] text-accent">Forgot password?</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={switchMode} accessibilityRole="button" disabled={busy} className="mt-5xl items-center py-lg">
                  <Text className="font-body-medium text-[14px] text-secondary">
                    {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </StyledSafeAreaView>
    </View>
  );
}
