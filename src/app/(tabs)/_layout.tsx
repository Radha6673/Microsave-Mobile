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
import { useTranslation } from "@/hooks/useTranslation";
import { THEME } from "@/lib/theme";

export default function TabsLayout() {
  const { t } = useTranslation();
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
          title: t("tabHome"),
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} />,
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: t("tabGoals"),
          tabBarIcon: ({ color, size }) => (
            <Target size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="grow"
        options={{
          title: t("tabGrow"),
          tabBarIcon: ({ color, size }) => (
            <Sparkles size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: t("tabActivity"),
          tabBarIcon: ({ color, size }) => (
            <Activity size={size - 2} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabProfile"),
          tabBarIcon: ({ color, size }) => (
            <UserIcon size={size - 2} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
