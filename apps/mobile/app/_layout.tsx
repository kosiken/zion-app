import "../global.css";
import { useEffect } from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { Platform, View } from "react-native";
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
import { SessionProvider, useSession } from "../src/lib/session";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return <SessionProvider><AppNavigator /></SessionProvider>;
}

function AppNavigator() {
  const router = useRouter();
  const { user, onboarded, loading } = useSession();

  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_500Medium_Italic,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });
  useEffect(() => {
    // Local scheduled notifications are native-only; Safari also rejects prompts outside a tap.
    if (Platform.OS !== "web") rescheduleAll().catch(() => {});
  }, []);

  // Tapping a notification can deep-link into a screen
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const route = resp?.notification?.request?.content?.data?.route;
      if (typeof route === "string" && route) {
        try { router.push(route); } catch { /* ignore */ }
      }
    });
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    if ((fontsLoaded || Platform.OS === "web") && !loading) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, loading]);

  // WebKit can leave some document.fonts.load() promises pending forever, so on web
  // render immediately and let the browser swap fonts in when they arrive.
  if ((!fontsLoaded && Platform.OS !== "web") || loading) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.pine },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Protected guard={!user}>
          <Stack.Screen name="auth" />
        </Stack.Protected>
        <Stack.Protected guard={!!user && !onboarded}>
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!user && onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="devotional" options={{ presentation: "card" }} />
          <Stack.Screen name="update" />
          <Stack.Screen name="reminders" />
          <Stack.Screen name="prayer" />
          <Stack.Screen name="give" />
          <Stack.Screen name="game" options={{ presentation: "modal" }} />
          <Stack.Screen name="leaderboard" />
          <Stack.Screen name="profile" />
        </Stack.Protected>
      </Stack>
    </View>
  );
}
