import { View, Text } from "react-native";
import { ScrollView } from "../src/components/core";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../src/theme";
import { firebasePlatforms } from "../src/lib/firebase";

// Shown only in a build that was produced WITHOUT Firebase credential files.
// It explains what to do rather than dropping the user into a login screen
// that cannot authenticate. See FIREBASE-SETUP.md.
export default function FirebaseSetup() {
  const p = firebasePlatforms();
  return (
    <View className="flex-1 bg-background">
      <LinearGradient colors={["#1C2E23", colors.pine]} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerClassName="grow p-7xl pt-9xl">
            <View className="w-[64px] h-[64px] rounded-[18px] bg-[rgba(233,206,159,0.1)] items-center justify-center mb-5xl">
              <MaterialCommunityIcons name="shield-key-outline" size={32} color={colors.sand} />
            </View>
            <Text className="font-body-medium text-[11px] tracking-[2.5px] uppercase text-sand">
              Almost ready
            </Text>
            <Text className="font-display text-[30px] leading-[34px] text-cream mt-lg">
              Firebase isn't{"\n"}configured yet.
            </Text>
            <Text className="font-body text-[15px] leading-[23px] text-sage mt-xl">
              Accounts and the shared leaderboard need this app's Firebase
              credential files. They aren't bundled into this build, so sign-in
              is turned off until they're added.
            </Text>

            <View className="mt-7xl bg-surface border border-border rounded-card p-4xl gap-3xl">
              <Text className="font-display text-[18px] text-cream">What to do</Text>
              <Text className="font-body text-[14px] leading-[21px] text-sage">
                1. Create (or open) the Zion Firebase project.{"\n"}
                2. Download{" "}
                <Text className="font-body-medium text-cream">google-services.json</Text> (Android)
                and{" "}
                <Text className="font-body-medium text-cream">GoogleService-Info.plist</Text> (iOS).{"\n"}
                3. Place them in the project root and rebuild the dev client.
              </Text>
              <Text className="font-body text-[13px] leading-[20px] text-sage-dim">
                Full walkthrough: FIREBASE-SETUP.md in the project.
              </Text>
            </View>

            <View className="mt-5xl flex-row gap-lg">
              <StatusChip label="Android" ok={p.android} />
              <StatusChip label="iOS" ok={p.ios} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

interface StatusChipProps {
  label: string;
  ok: boolean;
}
function StatusChip({ label, ok }: StatusChipProps) {
  return (
    <View
      className={`flex-row items-center gap-sm py-md px-2xl rounded-pill ${
        ok ? "bg-[rgba(143,201,160,0.14)]" : "bg-[rgba(169,184,174,0.12)]"
      }`}
    >
      <MaterialCommunityIcons
        name={ok ? "check-circle" : "circle-outline"}
        size={14}
        color={ok ? colors.success : colors.sageDim}
      />
      <Text className="font-body-medium text-[12px] text-cream">{label}</Text>
    </View>
  );
}
