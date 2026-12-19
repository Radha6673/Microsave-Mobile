import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { CalendarClock, Pause, Play, Plus } from "lucide-react-native";
import { mandatesApi, type EndpointResult } from "@/lib/api";
import { PreviewBanner } from "@/components/PreviewBanner";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR, formatShortDate } from "@/lib/theme";
import type { Mandate } from "@/types/api";

export default function MandatesScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["mandates"],
    queryFn: () => mandatesApi.list(),
  });

  const [upiId, setUpiId] = useState("saver@okicici");
  const [amount, setAmount] = useState("20");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">(
    "daily"
  );

  const mandates = query.data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: () =>
      mandatesApi.create({
        upiId: upiId.trim() || "saver@okicici",
        amount: Math.max(10, Number(amount) || 20),
        frequency,
      }),
    onSuccess: (res) => {
      queryClient.setQueryData<EndpointResult<Mandate[]>>(
        ["mandates"],
        (prev) => ({
          live: res.live,
          data: [res.data, ...(prev?.data ?? [])],
        })
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
    }: {
      id: string;
      nextStatus: "active" | "paused";
    }) => mandatesApi.toggleStatus(id, nextStatus),
    onSuccess: (_, vars) => {
      queryClient.setQueryData<EndpointResult<Mandate[]>>(
        ["mandates"],
        (prev) =>
          prev
            ? {
                ...prev,
                data: prev.data.map((m) =>
                  m.id === vars.id ? { ...m, status: vars.nextStatus } : m
                ),
              }
            : prev
      );
      Haptics.selectionAsync().catch(() => {});
    },
  });

  const isPreview = query.data ? !query.data.live : false;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="UPI AutoPay Mandates"
        subtitle="Recurring automated micro-savings"
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <PreviewBanner visible={isPreview} featureName="AutoPay Mandates" />

        {/* Setup Card */}
        <View className="rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center gap-2">
            <CalendarClock size={17} color={THEME.navy} />
            <Text className="text-sm font-extrabold text-navy">
              Create AutoPay Rule
            </Text>
          </View>

          <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-secondary">
            UPI ID
          </Text>
          <TextInput
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
            placeholder="name@okhdfcbank"
            className="mt-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink"
          />

          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <Text className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Amount (₹)
              </Text>
              <TextInput
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/\D/g, ""))}
                keyboardType="number-pad"
                className="mt-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-navy"
              />
            </View>
            <View className="flex-[1.5]">
              <Text className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Frequency
              </Text>
              <View className="mt-1 flex-row gap-1.5">
                {(["daily", "weekly", "monthly"] as const).map((freq) => {
                  const selected = frequency === freq;
                  return (
                    <Pressable
                      key={freq}
                      onPress={() => setFrequency(freq)}
                      className={`flex-1 items-center rounded-xl border py-2.5 ${
                        selected
                          ? "border-navy bg-navy"
                          : "border-border bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold capitalize ${
                          selected ? "text-white" : "text-ink-secondary"
                        }`}
                      >
                        {freq}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <Pressable
            onPress={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className="mt-4 min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-xl bg-teal py-3"
          >
            {createMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Plus size={16} color="#FFFFFF" />
                <Text className="text-sm font-bold text-white">
                  Activate AutoPay Mandate
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Active Mandates */}
        <Text className="mb-2.5 mt-5 text-sm font-extrabold text-navy">
          Your Mandates ({mandates.length})
        </Text>

        {query.isLoading ? (
          <View className="items-center py-10">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <View className="gap-3">
            {mandates.map((m) => {
              const isActive = m.status === "active";
              return (
                <View
                  key={m.id}
                  className="flex-row items-center justify-between rounded-2xl border border-border bg-white p-4"
                >
                  <View className="flex-1 pr-3">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-base font-extrabold text-navy">
                        {formatINR(m.amount)}{" "}
                        <Text className="text-xs font-semibold capitalize text-ink-muted">
                          / {m.frequency}
                        </Text>
                      </Text>
                      <View
                        className={`rounded-full px-2 py-0.5 ${
                          isActive ? "bg-teal-soft" : "bg-gold-soft"
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-bold uppercase ${
                            isActive ? "text-teal" : "text-gold-dark"
                          }`}
                        >
                          {m.status}
                        </Text>
                      </View>
                    </View>
                    <Text className="mt-1 text-xs font-medium text-ink-secondary">
                      UPI: {m.upiId}
                    </Text>
                    <Text className="mt-0.5 text-[11px] text-ink-muted">
                      Next debit: {formatShortDate(m.nextDebitAt)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      toggleMutation.mutate({
                        id: m.id,
                        nextStatus: isActive ? "paused" : "active",
                      })
                    }
                    className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface"
                  >
                    {isActive ? (
                      <Pause size={16} color={THEME.navy} />
                    ) : (
                      <Play size={16} color={THEME.teal} />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
