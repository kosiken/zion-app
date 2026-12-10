import "../global.css";
import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { View } from "react-native";
import {
  useFonts,
  Fraunces_600SemiBold,
  Fraunces_500Medium_Italic,
} from "@expo-google-fonts/fraunces";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { colors } from "../src/theme";
import { rescheduleAll } from "../src/lib/notify";
import { AuthProvider, useAuth } from "../src/lib/AuthContext";
import { ThemeProvider, useTheme } from "../src/lib/ThemeContext";
import { applyCachedSettings, loadContent } from "../src/lib/content";

SplashScreen.preventAutoHideAsync().catch(() => {});
const SPLASH_MAX_MS = 10_000;

const ROUTE = {
  "firebase-setup": "/firebase-setup",
  "(auth)": "/(auth)/sign-in",
  onboarding: "/onboarding",
} as const satisfies Record<string, Href>;

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { status } = useAuth();
  const { mode, ready: themeReady } = useTheme();
  const [booting, setBooting] = useState(true);

  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_500Medium_Italic,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  // One-time boot work: local notification reschedule (preserved behavior).
  useEffect(() => {
    (async () => {
      // Last-known dashboard settings first (instant, offline-safe), then
      // refresh content in the background and re-plan notifications with it.
      await applyCachedSettings().catch(() => {});
      setBooting(false);
      try {
        await loadContent({ force: true });
        await rescheduleAll();
      } catch {
        /* ignore */
      }
    })();
  }, []);

  // Notification deep links (preserved).
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const route = resp?.notification?.request?.content?.data?.route;
      if (route) {
        try {
          router.push(route as Href);
        } catch {
          /* ignore */
        }
      }
    });
    return () => sub.remove();
  }, [router]);

  // The session (src/lib/AuthContext.tsx) decides where the member belongs;
  // this only waits for it and for the fonts/boot work.
  const ready = fontsLoaded && !booting && status !== "loading";

  useEffect(() => {
    if (!ready) return;
    const seg0 = segments[0];
    const target =
      status === "unconfigured"
        ? "firebase-setup"
        : status === "signed-out"
          ? "(auth)"
          : status === "needs-onboarding"
            ? "onboarding"
            : null; // ready: anywhere in the app except the gate screens
    if (target) {
      if (seg0 !== target) router.replace(ROUTE[target]);
    } else if (seg0 === "(auth)" || seg0 === "onboarding" || seg0 === "firebase-setup") {
      router.replace("/(tabs)");
    }
  }, [ready, status, segments, router]);

  // Hide the splash once we know where to go. (Not from onLayout: that fires once,
  // usually before the session is ready, which left the splash up forever.)
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Safety net: never hold the splash longer than this, even if something hangs.
  useEffect(() => {
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), SPLASH_MAX_MS);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded || !themeReady) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <StatusBar style={mode === "light" ? "dark" : "light"} />
      <Stack
        key={mode}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.pine },
          // One consistent motion language: pushed screens slide in from the
          // right; sign-in / onboarding / setup cross-fade; the game rises up.
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="(auth)" options={{ gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
        <Stack.Screen name="devotional" options={{ presentation: "card" }} />
        <Stack.Screen name="update" />
        <Stack.Screen name="reminders" />
        <Stack.Screen name="prayer" />
        <Stack.Screen name="give" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="game" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="study" />
        <Stack.Screen name="sermon-note" />
        <Stack.Screen name="journal" />
        <Stack.Screen name="bible" />
        <Stack.Screen name="community" />
        <Stack.Screen name="roots/index" />
        <Stack.Screen name="roots/lesson" />
        <Stack.Screen name="roots/quiz" />
        <Stack.Screen name="roots/certificate" />
        <Stack.Screen name="puzzle" options={{ presentation: "modal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="firebase-setup" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
