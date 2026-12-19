import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { THEME } from "@/lib/theme";

export default function IndexScreen() {
  const { isHydrated, isAuthenticated } = useAuth();

  if (!isHydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-navy">
        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-teal">
          <Text className="text-2xl font-black text-white">₹</Text>
        </View>
        <Text className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          MicroSave
        </Text>
        <Text className="mt-1 text-xs text-white/75">
          Every ₹10 counts toward your future
        </Text>
        <ActivityIndicator
          size="small"
          color={THEME.gold}
          style={{ marginTop: 24 }}
        />
      </View>
    );
  }

  return <Redirect href={isAuthenticated ? "/(tabs)" : "/(auth)/login"} />;
}
