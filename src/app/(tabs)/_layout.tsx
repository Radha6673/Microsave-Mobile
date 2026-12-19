import React from "react";
import { Tabs } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  Activity,
  Home,
  Sparkles,
  Target,
  User as UserIcon,
} from "lucide-react-native";
import { THEME } from "@/lib/theme";

export default function TabsLayout() {
  const triggerTabHaptic = () => {
    Haptics.selectionAsync().catch(() => {});
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: THEME.navy,
        tabBarInactiveTintColor: THEME.muted,
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: THEME.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
      }}
      screenListeners={{
        tabPress: triggerTabHaptic,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: "Goals",
          tabBarIcon: ({ color, size }) => (
            <Target size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grow"
        options={{
          title: "Grow",
          tabBarIcon: ({ color, size }) => (
            <Sparkles size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: "Activity",
          tabBarIcon: ({ color, size }) => (
            <Activity size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <UserIcon size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
