import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Coins, Landmark, TrendingUp } from "lucide-react-native";
import { holdingsApi } from "@/lib/api";
import { PreviewBanner } from "@/components/PreviewBanner";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR } from "@/lib/theme";

export default function HoldingsScreen() {
  const router = useRouter();
  const query = useQuery({
    queryKey: ["holdings"],
    queryFn: () => holdingsApi.list(),
  });

  const holdings = query.data?.data ?? [];
  const totalInvested = holdings.reduce((s, h) => s + h.investedAmount, 0);
  const totalValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const totalGain = totalValue - totalInvested;
  const isPreview = query.data ? !query.data.live : false;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="Holdings & Gold"
        subtitle="Micro-portfolio allocation"
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <PreviewBanner visible={isPreview} featureName="Holdings" />

        {query.isLoading ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <>
            <View className="rounded-3xl bg-navy p-5">
              <Text className="text-xs font-semibold uppercase tracking-wider text-white/75">
                Current Portfolio Value
              </Text>
              <Text className="mt-1 text-3xl font-extrabold text-white">
                {formatINR(totalValue)}
              </Text>
              <View className="mt-2 flex-row items-center gap-2">
                <View className="flex-row items-center gap-1 rounded-full bg-teal px-2.5 py-1">
                  <TrendingUp size={12} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    +{formatINR(totalGain)} returns
                  </Text>
                </View>
                <Text className="text-xs text-white/70">
                  Invested {formatINR(totalInvested)}
                </Text>
              </View>
            </View>

            <View className="mt-5 gap-3">
              {holdings.map((item) => {
                const isGold = item.assetType === "digital_gold";
                return (
                  <View
                    key={item.id}
                    className="rounded-2xl border border-border bg-white p-4"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View
                          className={`h-11 w-11 items-center justify-center rounded-xl ${
                            isGold ? "bg-gold-soft" : "bg-teal-soft"
                          }`}
                        >
                          {isGold ? (
                            <Coins size={20} color={THEME.goldDark} />
                          ) : (
                            <Landmark size={20} color={THEME.teal} />
                          )}
                        </View>
                        <View>
                          <Text className="text-sm font-extrabold text-navy">
                            {item.title}
                          </Text>
                          <Text className="text-xs text-ink-muted">
                            {item.unitsLabel ?? item.apyLabel ?? "Active Vault"}
                          </Text>
                        </View>
                      </View>

                      <View className="items-end">
                        <Text className="text-base font-extrabold text-navy">
                          {formatINR(item.currentValue)}
                        </Text>
                        <Text className="text-xs font-bold text-teal">
                          +{item.returnPercent.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            <Pressable
              onPress={() => router.push("/save-modal")}
              className="mt-6 min-h-[50px] items-center justify-center rounded-2xl bg-teal py-3.5"
            >
              <Text className="text-sm font-bold text-white">
                Add Funds to Portfolio
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
