import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Coins, Sparkles, Zap } from "lucide-react-native";
import { ApiError, roundupsApi } from "@/lib/api";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatDateTime, formatINR } from "@/lib/theme";
import type { RoundupsResponse } from "@/types/api";

const ROUND_STEPS: (10 | 50 | 100)[] = [10, 50, 100];

export default function RoundupsScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["roundups"],
    queryFn: () => roundupsApi.getOverview(),
  });

  const [simMerchant, setSimMerchant] = useState("Chai Point UPI");
  const [simAmount, setSimAmount] = useState("43");
  const [feedback, setFeedback] = useState<string | null>(null);

  const roundup = query.data?.roundup ?? null;
  const sweeps = query.data?.sweeps ?? [];

  const updateMutation = useMutation({
    mutationFn: (patch: {
      enabled?: boolean;
      roundTo?: 10 | 50 | 100;
      autoSweep?: boolean;
    }) => roundupsApi.updateSettings(patch),
    onSuccess: (res) => {
      queryClient.setQueryData<RoundupsResponse>(["roundups"], (prev) =>
        prev ? { ...prev, roundup: res.roundup } : prev
      );
      Haptics.selectionAsync().catch(() => {});
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError ? err.message : "Could not update settings."
      );
    },
  });

  const simMutation = useMutation({
    mutationFn: () =>
      roundupsApi.simulateSpend({
        spendAmount: Math.max(1, Number(simAmount) || 43),
        merchant: simMerchant.trim() || "UPI Merchant",
      }),
    onSuccess: async (res) => {
      queryClient.setQueryData<RoundupsResponse>(["roundups"], (prev) => ({
        roundup: res.roundup,
        sweeps: res.sweep
          ? [res.sweep, ...(prev?.sweeps ?? [])]
          : (prev?.sweeps ?? []),
      }));
      setFeedback(
        res.autoSwept
          ? `Rounded up ${formatINR(res.roundupAmount)} and auto-swept to your savings!`
          : `Added ${formatINR(res.roundupAmount)} spare change to pending jar.`
      );
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (res.autoSwept) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
          queryClient.invalidateQueries({ queryKey: ["goals"] }),
          queryClient.invalidateQueries({ queryKey: ["savings-history"] }),
        ]);
      }
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError ? err.message : "Simulation failed."
      );
    },
  });

  const sweepMutation = useMutation({
    mutationFn: () => roundupsApi.sweep(),
    onSuccess: async (res) => {
      queryClient.setQueryData<RoundupsResponse>(["roundups"], (prev) => ({
        roundup: res.roundup,
        sweeps: [res.sweep, ...(prev?.sweeps ?? [])],
      }));
      setFeedback(`Swept ${formatINR(res.sweep.amount)} into your savings!`);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["goals"] }),
        queryClient.invalidateQueries({ queryKey: ["savings-history"] }),
      ]);
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError ? err.message : "Could not sweep pending jar."
      );
    },
  });

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="UPI Round-ups"
        subtitle="Spare change from every UPI payment"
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
          <View className="mb-3 flex-row items-center gap-2 rounded-2xl bg-teal px-4 py-3">
            <Sparkles size={15} color="#FFFFFF" />
            <Text className="flex-1 text-xs font-bold text-white">
              {feedback}
            </Text>
          </View>
        ) : null}

        {query.isLoading || !roundup ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <>
            <View className="rounded-3xl bg-navy p-5">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-semibold text-white/75">
                    Pending Round-up Jar
                  </Text>
                  <Text className="mt-1 text-3xl font-extrabold text-white">
                    {formatINR(roundup.pendingAmount)}
                  </Text>
                  <Text className="mt-1 text-xs text-teal-soft">
                    {roundup.pendingCount} spends · Auto-sweep at{" "}
                    {formatINR(roundup.sweepThreshold)}
                  </Text>
                </View>
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <Coins size={24} color={THEME.gold} />
                </View>
              </View>

              {roundup.pendingAmount > 0 ? (
                <Pressable
                  onPress={() => sweepMutation.mutate()}
                  disabled={sweepMutation.isPending}
                  className="mt-4 min-h-[44px] items-center justify-center rounded-xl bg-gold py-2.5"
                >
                  {sweepMutation.isPending ? (
                    <ActivityIndicator color={THEME.navyDark} size="small" />
                  ) : (
                    <Text className="text-xs font-extrabold text-navy-dark">
                      Sweep {formatINR(roundup.pendingAmount)} Now
                    </Text>
                  )}
                </Pressable>
              ) : null}
            </View>

            {/* Rule Config */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-extrabold text-navy">
                    Enable Round-ups
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    Round up every UPI spend to nearest ₹{roundup.roundTo}
                  </Text>
                </View>
                <Switch
                  value={roundup.enabled}
                  onValueChange={(enabled) => updateMutation.mutate({ enabled })}
                  trackColor={{ false: "#CBD5E1", true: THEME.teal }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View className="mt-3 flex-row items-center justify-between border-t border-border/60 pt-3">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-navy">
                    Auto-Sweep at {formatINR(roundup.sweepThreshold)}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    Automatically deposit once jar hits threshold
                  </Text>
                </View>
                <Switch
                  value={roundup.autoSweep}
                  onValueChange={(autoSweep) =>
                    updateMutation.mutate({ autoSweep })
                  }
                  trackColor={{ false: "#CBD5E1", true: THEME.teal }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Round Up To Nearest
              </Text>
              <View className="mt-2 flex-row gap-2">
                {ROUND_STEPS.map((step) => {
                  const selected = roundup.roundTo === step;
                  return (
                    <Pressable
                      key={step}
                      onPress={() => updateMutation.mutate({ roundTo: step })}
                      className={`flex-1 items-center rounded-xl border py-2.5 ${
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
                        ₹{step}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Simulate Spend */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <View className="flex-row items-center gap-2">
                <Zap size={16} color={THEME.goldDark} />
                <Text className="text-sm font-extrabold text-navy">
                  Simulate UPI Spend
                </Text>
              </View>
              <View className="mt-3 flex-row gap-2">
                <TextInput
                  value={simMerchant}
                  onChangeText={setSimMerchant}
                  placeholder="Merchant"
                  className="flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
                />
                <TextInput
                  value={simAmount}
                  onChangeText={(t) => setSimAmount(t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  placeholder="₹"
                  className="w-20 rounded-xl border border-border bg-surface px-3 py-2.5 text-center text-xs font-bold text-navy"
                />
              </View>
              <Pressable
                onPress={() => simMutation.mutate()}
                disabled={simMutation.isPending}
                className="mt-3 min-h-[44px] items-center justify-center rounded-xl bg-teal py-2.5"
              >
                {simMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-xs font-bold text-white">
                    Simulate Spend & Round Up
                  </Text>
                )}
              </Pressable>
            </View>

            {/* Recent Round-up Spends */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <Text className="mb-2 text-sm font-extrabold text-navy">
                Recent Spends ({roundup.recentSpends.length})
              </Text>
              {roundup.recentSpends.length === 0 ? (
                <Text className="py-4 text-center text-xs text-ink-muted">
                  No round-up spends yet. Simulate a UPI spend above!
                </Text>
              ) : (
                roundup.recentSpends.map((ev) => (
                  <View
                    key={ev.id}
                    className="flex-row items-center justify-between border-b border-border/60 py-3 last:border-b-0"
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-sm font-semibold text-ink">
                        {ev.merchant}
                      </Text>
                      <Text className="text-xs text-ink-muted">
                        Spent {formatINR(ev.spendAmount)} ·{" "}
                        {ev.swept ? "Swept" : "Pending"} ·{" "}
                        {formatDateTime(ev.createdAt)}
                      </Text>
                    </View>
                    <Text className="text-sm font-extrabold text-teal">
                      +{formatINR(ev.roundupAmount)}
                    </Text>
                  </View>
                ))
              )}

              {sweeps.length > 0 ? (
                <Text className="mt-3 text-[11px] font-medium text-ink-muted">
                  Completed sweeps: {sweeps.length}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
