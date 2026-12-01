import { Text, View } from "react-native";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { colors, fonts } from "../../src/theme";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  return (
    <Tabs
      screenListeners={{
        tabPress: () => Haptics.selectionAsync().catch(() => {}),
      }}
      screenOptions={{
        headerShown: false,
        // Subtle cross-fade + slide between tabs instead of an abrupt swap.
        animation: "shift",
        transitionSpec: { animation: "timing", config: { duration: 220 } },
        sceneStyle: { backgroundColor: colors.pine },
        tabBarActiveTintColor: colors.sand,
        tabBarInactiveTintColor: colors.sageDim,
        tabBarStyle: {
          backgroundColor: colors.pine2,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          // Fits every phone: tall home-indicator iPhones and button-nav Androids.
          height: 64 + bottom,
          paddingTop: 6,
          paddingBottom: bottom,
        },
        // Custom label: the default one clips descenders (y, g, p) in this font.
        tabBarLabel: ({ color, children }) => (
          <Text style={{ fontFamily: fonts.bodyMed, fontSize: 11, lineHeight: 16, letterSpacing: 0.3, color, flexShrink: 0, marginTop: 2 }} numberOfLines={1}>
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="home-variant" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="grow"
        options={{
          title: "Grow",
tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="sprout" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="bible"
        options={{
          title: "Bible",
          tabBarIcon: ({ focused }) => (
            <View style={{ width: 52, height: 52, borderRadius: 26, marginTop: -18, alignItems: "center", justifyContent: "center", backgroundColor: focused ? colors.sand : colors.card, borderWidth: 1.5, borderColor: colors.sand, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
              <MaterialCommunityIcons name="book-open-page-variant" size={24} color={focused ? colors.onAccent : colors.sand} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="sermons"
        options={{
          title: "Sermons",
tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="microphone-variant" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: "Play",
tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="gamepad-variant" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="dots-horizontal-circle" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}

