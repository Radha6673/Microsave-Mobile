import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Coins, Zap } from "lucide-react-native";
import { roundupsApi, type EndpointResult } from "@/lib/api";
import { PreviewBanner } from "@/components/PreviewBanner";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatDateTime, formatINR } from "@/lib/theme";
import type { RoundupConfig, RoundupEvent } from "@/types/api";

const ROUND_STEPS: (10 | 20 | 50 | 100)[] = [10, 20, 50, 100];

type RoundupsOverview = { config: RoundupConfig; events: RoundupEvent[] };

export default function RoundupsScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["roundups"],
    queryFn: () => roundupsApi.getOverview(),
  });

  const [simMerchant, setSimMerchant] = useState("Tea Stall UPI");
  const [simAmount, setSimAmount] = useState("43");

  const config = query.data?.data.config ?? null;
  const events = query.data?.data.events ?? [];

  const updateMutation = useMutation({
    mutationFn: (patch: Partial<RoundupConfig>) =>
      roundupsApi.updateConfig(patch),
    onMutate: (patch) => {
      queryClient.setQueryData<EndpointResult<RoundupsOverview>>(
        ["roundups"],
        (prev) =>
          prev
            ? {
                ...prev,
                data: {
                  ...prev.data,
                  config: { ...prev.data.config, ...patch },
                },
              }
            : prev
      );
    },
    onSuccess: (res) => {
      queryClient.setQueryData<EndpointResult<RoundupsOverview>>(
        ["roundups"],
        (prev) =>
          prev
            ? {
                live: res.live,
                data: { ...prev.data, config: res.data },
              }
            : prev
      );
      Haptics.selectionAsync().catch(() => {});
    },
  });

  const simMutation = useMutation({
    mutationFn: () =>
      roundupsApi.simulatePurchase(
        Math.max(1, Number(simAmount) || 43),
        simMerchant.trim() || "UPI Merchant"
      ),
    onSuccess: (res) => {
      queryClient.setQueryData<EndpointResult<RoundupsOverview>>(
        ["roundups"],
        (prev) =>
          prev
            ? {
                live: res.live,
                data: {
                  config: {
                    ...prev.data.config,
                    todayRoundedUp:
                      prev.data.config.todayRoundedUp + res.data.roundupAmount,
                    totalRoundedUp:
                      prev.data.config.totalRoundedUp + res.data.roundupAmount,
                  },
                  events: [res.data, ...prev.data.events],
                },
              }
            : prev
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
  });

  const isPreview = query.data ? !query.data.live : false;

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
      >
        <PreviewBanner visible={isPreview} featureName="Round-ups" />

        {query.isLoading || !config ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <>
            <View className="rounded-3xl bg-navy p-5">
              <View className="flex-row items-center justify-between">
                <View>
                  <Text className="text-xs font-semibold text-white/75">
                    Total Rounded Up
                  </Text>
                  <Text className="mt-1 text-3xl font-extrabold text-white">
                    {formatINR(config.totalRoundedUp)}
                  </Text>
                  <Text className="mt-1 text-xs text-teal-soft">
                    Today: {formatINR(config.todayRoundedUp)} · Cap:{" "}
                    {formatINR(config.dailyCap)}/day
                  </Text>
                </View>
                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <Coins size={24} color={THEME.gold} />
                </View>
              </View>
            </View>

            {/* Rule Config */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-extrabold text-navy">
                    Auto-Sweep Spare Change
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    Round up every UPI spend to nearest ₹{config.stepAmount}
                  </Text>
                </View>
                <Switch
                  value={config.enabled}
                  onValueChange={(enabled) => updateMutation.mutate({ enabled })}
                  trackColor={{ false: "#CBD5E1", true: THEME.teal }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Round Up To Nearest
              </Text>
              <View className="mt-2 flex-row gap-2">
                {ROUND_STEPS.map((step) => {
                  const selected = config.stepAmount === step;
                  return (
                    <Pressable
                      key={step}
                      onPress={() => updateMutation.mutate({ stepAmount: step })}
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
                  Test Round-up Calculation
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
                <Text className="text-xs font-bold text-white">
                  Simulate UPI Spend
                </Text>
              </Pressable>
            </View>

            {/* Recent Round-up Events */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <Text className="mb-2 text-sm font-extrabold text-navy">
                Round-up Ledger
              </Text>
              {events.map((ev) => (
                <View
                  key={ev.id}
                  className="flex-row items-center justify-between border-b border-border/60 py-3 last:border-b-0"
                >
                  <View className="flex-1 pr-2">
                    <Text className="text-sm font-semibold text-ink">
                      {ev.merchant}
                    </Text>
                    <Text className="text-xs text-ink-muted">
                      Paid {formatINR(ev.spentAmount)} ·{" "}
                      {formatDateTime(ev.createdAt)}
                    </Text>
                  </View>
                  <Text className="text-sm font-extrabold text-teal">
                    +{formatINR(ev.roundupAmount)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
