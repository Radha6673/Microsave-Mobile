import React from "react";
import { Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { THEME } from "@/lib/theme";

interface PreviewBannerProps {
  visible: boolean;
  featureName: string;
}

export function PreviewBanner({ visible, featureName }: PreviewBannerProps) {
  if (!visible) return null;

  return (
    <View className="mb-4 flex-row items-start gap-2.5 rounded-2xl border border-gold/40 bg-gold-soft px-3.5 py-3">
      <Info size={16} color={THEME.goldDark} style={{ marginTop: 2 }} />
      <Text className="flex-1 text-xs leading-5 text-ink-secondary">
        <Text className="font-bold text-ink">{featureName} Preview: </Text>
        Showing ready-to-sync UI state while this server endpoint rolls out on
        the backend.
      </Text>
    </View>
  );
}
