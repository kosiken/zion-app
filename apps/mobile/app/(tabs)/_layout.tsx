import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, fonts } from "../../src/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sand,
        tabBarInactiveTintColor: colors.sageDim,
        tabBarStyle: {
          backgroundColor: colors.pine2,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 86,
          paddingTop: 8,
          paddingBottom: 28,
        },
        tabBarLabelStyle: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 0.3 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name="home-variant" size={size} color={focused ? colors.sand : colors.sageDim} />
          ),
        }}
      />
      <Tabs.Screen
        name="grow"
        options={{
          title: "Grow",
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name="sprout" size={size} color={focused ? colors.sand : colors.sageDim} />
          ),
        }}
      />
      <Tabs.Screen
        name="sermons"
        options={{
          title: "Sermons",
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name="play-circle" size={size} color={focused ? colors.sand : colors.sageDim} />
          ),
        }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: "Play",
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name="gamepad-variant" size={size} color={focused ? colors.sand : colors.sageDim} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ focused, size }) => (
            <MaterialCommunityIcons name="dots-horizontal-circle" size={size} color={focused ? colors.sand : colors.sageDim} />
          ),
        }}
      />
    </Tabs>
  );
}
