import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { THEME } from "@/lib/theme";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightSlot?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  rightSlot,
}: ScreenHeaderProps) {
  const router = useRouter();

  return (
    <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
      <View className="flex-row flex-1 items-center gap-2.5">
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-white active:opacity-80"
          >
            <ChevronLeft size={20} color={THEME.navy} />
          </Pressable>
        ) : null}
        <View className="flex-1">
          <Text numberOfLines={1} className="text-xl font-extrabold text-navy">
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} className="text-xs text-ink-muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>
  );
}
