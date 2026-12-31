import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Coins, Landmark, ShieldCheck, TrendingUp } from "lucide-react-native";
import { ApiError, holdingsApi } from "@/lib/api";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR } from "@/lib/theme";
import type { HoldingAssetId, HoldingsResponse } from "@/types/api";

export default function HoldingsScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["holdings"],
    queryFn: () => holdingsApi.list(),
  });

  const [panNumber, setPanNumber] = useState("");
  const [buyAsset, setBuyAsset] = useState<HoldingAssetId>("gold_digital");
  const [buyAmount, setBuyAmount] = useState("100");
  const [feedback, setFeedback] = useState<string | null>(null);

  const data = query.data;

  const kycMutation = useMutation({
    mutationFn: () =>
      holdingsApi.verifyKyc({
        panNumber: panNumber.trim().toUpperCase(),
      }),
    onSuccess: async (res) => {
      setFeedback(res.message);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["holdings"] });
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError ? err.message : "PAN verification failed."
      );
    },
  });

  const buyMutation = useMutation({
    mutationFn: () =>
      holdingsApi.buy({
        asset: buyAsset,
        amount: Math.max(10, Number(buyAmount) || 100),
        riskDisclosureAccepted: true,
      }),
    onSuccess: async (res) => {
      queryClient.setQueryData<HoldingsResponse>(["holdings"], res);
      setFeedback(`Purchased ${formatINR(Number(buyAmount) || 100)} in ${buyAsset}!`);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) => {
      setFeedback(err instanceof ApiError ? err.message : "Purchase failed.");
    },
  });

  const redeemMutation = useMutation({
    mutationFn: ({ asset, units }: { asset: HoldingAssetId; units: number }) =>
      holdingsApi.redeem({ asset, units }),
    onSuccess: async (res) => {
      queryClient.setQueryData<HoldingsResponse>(["holdings"], res);
      setFeedback("Redemption order submitted!");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err) => {
      setFeedback(err instanceof ApiError ? err.message : "Redeem failed.");
    },
  });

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
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={THEME.navy}
          />
        }
      >
        {feedback ? (
          <View className="mb-3 rounded-2xl bg-teal px-4 py-3">
            <Text className="text-xs font-bold text-white">{feedback}</Text>
          </View>
        ) : null}

        {query.isLoading || !data ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <>
            <View className="rounded-3xl bg-navy p-5">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wider text-white/75">
                  Current Portfolio Value
                </Text>
                <View className="flex-row items-center gap-1 rounded-full bg-white/15 px-2.5 py-1">
                  <ShieldCheck size={12} color={THEME.gold} />
                  <Text className="text-[10px] font-bold uppercase text-gold-light">
                    KYC: {data.kycStatus}
                  </Text>
                </View>
              </View>
              <Text className="mt-1 text-3xl font-extrabold text-white">
                {formatINR(data.totals.currentValue)}
              </Text>
              <View className="mt-2 flex-row items-center gap-2">
                <View className="flex-row items-center gap-1 rounded-full bg-teal px-2.5 py-1">
                  <TrendingUp size={12} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    {data.totals.unrealizedPnl >= 0 ? "+" : ""}
                    {formatINR(data.totals.unrealizedPnl)} PnL
                  </Text>
                </View>
                <Text className="text-xs text-white/70">
                  Invested {formatINR(data.totals.investedAmount)}
                </Text>
              </View>
            </View>

            {/* PAN KYC Verification if pending */}
            {data.kycStatus !== "verified" ? (
              <View className="mt-4 rounded-2xl border border-gold/40 bg-gold-soft p-4">
                <Text className="text-sm font-extrabold text-navy">
                  Complete PAN KYC to Invest
                </Text>
                <Text className="mt-0.5 text-xs text-ink-secondary">
                  Enter 10-character PAN (e.g. ABCDE1234F)
                </Text>
                <View className="mt-3 flex-row gap-2">
                  <TextInput
                    value={panNumber}
                    onChangeText={(t) => setPanNumber(t.toUpperCase())}
                    autoCapitalize="characters"
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    className="flex-1 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-bold text-navy"
                  />
                  <Pressable
                    onPress={() => kycMutation.mutate()}
                    disabled={kycMutation.isPending || panNumber.length !== 10}
                    className="items-center justify-center rounded-xl bg-navy px-4 py-2.5"
                  >
                    <Text className="text-xs font-bold text-white">
                      Verify
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Buy Gold / MF */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <Text className="text-sm font-extrabold text-navy">
                Buy Investment Bucket
              </Text>
              <View className="mt-2.5 flex-row gap-2">
                {(
                  [
                    { id: "gold_mf", label: "Gold ETF MF" },
                    { id: "gold_digital", label: "24K Digital Gold" },
                  ] as const
                ).map((item) => {
                  const selected = buyAsset === item.id;
                  const meta = data.assets.find((a) => a.asset === item.id);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setBuyAsset(item.id)}
                      className={`flex-1 rounded-xl border p-2.5 ${
                        selected
                          ? "border-teal bg-teal-soft"
                          : "border-border bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          selected ? "text-teal" : "text-ink-secondary"
                        }`}
                      >
                        {meta?.schemeName ?? item.label}
                      </Text>
                      {meta?.quote?.buyPrice ? (
                        <Text className="mt-0.5 text-[11px] font-semibold text-navy">
                          {formatINR(meta.quote.buyPrice, true)} /{" "}
                          {meta.unitLabel ?? "unit"}
                        </Text>
                      ) : null}
                      {meta?.regulationLabel ? (
                        <Text className="mt-0.5 text-[10px] text-ink-muted">
                          {meta.regulationLabel}
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {(() => {
                const activeMeta = data.assets.find(
                  (a) => a.asset === buyAsset
                );
                if (!activeMeta?.riskDisclosure) return null;
                return (
                  <View className="mt-2.5 rounded-xl bg-gold-soft px-3 py-2">
                    <Text className="text-[11px] leading-4 text-gold-dark">
                      {activeMeta.riskDisclosure}
                    </Text>
                  </View>
                );
              })()}

              <View className="mt-3 flex-row gap-2">
                <TextInput
                  value={buyAmount}
                  onChangeText={(t) => setBuyAmount(t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  placeholder="Amount (₹)"
                  className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-navy"
                />
                <Pressable
                  onPress={() => buyMutation.mutate()}
                  disabled={buyMutation.isPending}
                  className="items-center justify-center rounded-xl bg-teal px-5 py-2.5"
                >
                  {buyMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-xs font-bold text-white">Buy</Text>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Holdings List */}
            <View className="mt-4 gap-3">
              {data.holdings.length === 0 ? (
                <View className="rounded-2xl border border-dashed border-border bg-white p-6">
                  <Text className="text-center text-xs text-ink-muted">
                    No holdings yet. Buy Digital Gold or Gold MF above!
                  </Text>
                </View>
              ) : (
                data.holdings.map((item) => {
                  const isGold = item.asset === "gold_digital";
                  const assetKey: HoldingAssetId =
                    item.asset === "gold_mf" ? "gold_mf" : "gold_digital";
                  return (
                    <View
                      key={item.id}
                      className="rounded-2xl border border-border bg-white p-4"
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row flex-1 items-center gap-3 pr-2">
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
                          <View className="flex-1">
                            <Text
                              numberOfLines={1}
                              className="text-sm font-extrabold text-navy"
                            >
                              {item.schemeName}
                            </Text>
                            <Text className="text-xs text-ink-muted">
                              {item.units.toFixed(4)} {item.unitLabel} ·{" "}
                              {item.partner}
                            </Text>
                          </View>
                        </View>

                        <View className="items-end">
                          <Text className="text-base font-extrabold text-navy">
                            {formatINR(item.currentValue)}
                          </Text>
                          <Text className="text-xs font-bold text-teal">
                            {item.pnlPercent >= 0 ? "+" : ""}
                            {item.pnlPercent.toFixed(1)}%
                          </Text>
                        </View>
                      </View>

                      {item.units > 0 ? (
                        <Pressable
                          onPress={() =>
                            redeemMutation.mutate({
                              asset: assetKey,
                              units: item.units,
                            })
                          }
                          disabled={redeemMutation.isPending}
                          className="mt-3 self-end rounded-lg border border-border bg-surface px-3 py-1.5"
                        >
                          <Text className="text-[11px] font-bold text-navy">
                            Redeem All Units
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
