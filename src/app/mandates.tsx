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
import {
  CalendarClock,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  Zap,
} from "lucide-react-native";
import { ApiError, mandatesApi } from "@/lib/api";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR, formatShortDate } from "@/lib/theme";
import type { Mandate, MandateFrequency } from "@/types/api";

const FREQUENCIES: { key: MandateFrequency; label: string }[] = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "as_presented", label: "On Demand" },
];

export default function MandatesScreen() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["mandates"],
    queryFn: () => mandatesApi.list(),
  });

  const [upiId, setUpiId] = useState("saver@okicici");
  const [maxAmount, setMaxAmount] = useState("100");
  const [frequency, setFrequency] = useState<MandateFrequency>("daily");
  const [feedback, setFeedback] = useState<string | null>(null);

  const mandates = query.data?.mandates ?? [];

  const updateListCache = (updated: Mandate, prepend = false) => {
    queryClient.setQueryData<{ mandates: Mandate[] }>(["mandates"], (prev) => {
      const list = prev?.mandates ?? [];
      if (prepend) return { mandates: [updated, ...list] };
      return {
        mandates: list.map((m) => (m.id === updated.id ? updated : m)),
      };
    });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const parsed = Number(maxAmount);
      if (!Number.isFinite(parsed) || parsed < 50 || parsed > 15000) {
        throw new Error("Max AutoPay amount must be between ₹50 and ₹15,000.");
      }
      return mandatesApi.create({
        upiId: upiId.trim() || "saver@okicici",
        maxAmount: parsed,
        frequency,
        consentAccepted: true,
      });
    },
    onSuccess: (res) => {
      updateListCache(res.mandate, true);
      setFeedback("AutoPay mandate created! Tap Authorize to activate.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Could not create mandate."
      );
    },
  });

  const authorizeMutation = useMutation({
    mutationFn: (id: string) => mandatesApi.authorize(id),
    onSuccess: (res) => {
      updateListCache(res.mandate);
      setFeedback("Mandate authorized and active!");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
    onError: (err) => {
      setFeedback(
        err instanceof ApiError ? err.message : "Authorization failed."
      );
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "active" | "paused" | "cancelled";
    }) => mandatesApi.update(id, { status }),
    onSuccess: (res) => {
      updateListCache(res.mandate);
      Haptics.selectionAsync().catch(() => {});
    },
    onError: (err) => {
      setFeedback(err instanceof ApiError ? err.message : "Update failed.");
    },
  });

  const debitMutation = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      mandatesApi.debit(id, { amount }),
    onSuccess: async (res) => {
      updateListCache(res.mandate);
      setFeedback(
        `AutoPay debit of ${formatINR(res.transaction.amount)} succeeded!`
      );
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["goals"] }),
        queryClient.invalidateQueries({ queryKey: ["savings-history"] }),
      ]);
    },
    onError: (err) => {
      setFeedback(err instanceof ApiError ? err.message : "Debit failed.");
    },
  });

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
          <View className="mb-3 rounded-2xl bg-navy px-4 py-3">
            <Text className="text-xs font-bold text-white">{feedback}</Text>
          </View>
        ) : null}

        {/* Setup Card */}
        <View className="rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center gap-2">
            <CalendarClock size={17} color={THEME.navy} />
            <Text className="text-sm font-extrabold text-navy">
              Create AutoPay Rule (₹50 – ₹15,000)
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

          <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-secondary">
            Max Amount (₹50 – ₹15,000)
          </Text>
          <TextInput
            value={maxAmount}
            onChangeText={(t) => setMaxAmount(t.replace(/\D/g, ""))}
            keyboardType="number-pad"
            className="mt-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-navy"
          />

          <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-secondary">
            Frequency
          </Text>
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {FREQUENCIES.map((freq) => {
              const selected = frequency === freq.key;
              return (
                <Pressable
                  key={freq.key}
                  onPress={() => setFrequency(freq.key)}
                  className={`rounded-xl border px-3 py-2 ${
                    selected
                      ? "border-navy bg-navy"
                      : "border-border bg-surface"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      selected ? "text-white" : "text-ink-secondary"
                    }`}
                  >
                    {freq.label}
                  </Text>
                </Pressable>
              );
            })}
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
                  Create AutoPay Mandate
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
        ) : mandates.length === 0 ? (
          <View className="rounded-2xl border border-dashed border-border bg-white p-6">
            <Text className="text-center text-xs text-ink-muted">
              No AutoPay mandates yet. Create one above!
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {mandates.map((m) => {
              const isActive = m.status === "active";
              const isPaused = m.status === "paused";
              const isPending =
                m.status !== "active" &&
                m.status !== "paused" &&
                m.status !== "cancelled";

              return (
                <View
                  key={m.id}
                  className="rounded-2xl border border-border bg-white p-4"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-base font-extrabold text-navy">
                          Max {formatINR(m.maxAmount)}{" "}
                          <Text className="text-xs font-semibold capitalize text-ink-muted">
                            / {m.frequency.replace("_", " ")}
                          </Text>
                        </Text>
                        <View
                          className={`rounded-full px-2 py-0.5 ${
                            isActive
                              ? "bg-teal-soft"
                              : isPaused
                                ? "bg-gold-soft"
                                : "bg-surface"
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold uppercase ${
                              isActive
                                ? "text-teal"
                                : isPaused
                                  ? "text-gold-dark"
                                  : "text-ink-muted"
                            }`}
                          >
                            {m.status}
                          </Text>
                        </View>
                      </View>
                      <Text className="mt-1 text-xs font-medium text-ink-secondary">
                        UPI: {m.upiId} · Debited: {formatINR(m.totalDebited)}
                      </Text>
                      {m.lastDebitedAt ? (
                        <Text className="mt-0.5 text-[11px] text-ink-muted">
                          Last debit: {formatShortDate(m.lastDebitedAt)}
                        </Text>
                      ) : null}
                    </View>

                    {(isActive || isPaused) && (
                      <Pressable
                        onPress={() =>
                          toggleMutation.mutate({
                            id: m.id,
                            status: isActive ? "paused" : "active",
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
                    )}
                  </View>

                  <View className="mt-3 flex-row gap-2">
                    {isPending ? (
                      <Pressable
                        onPress={() => authorizeMutation.mutate(m.id)}
                        disabled={authorizeMutation.isPending}
                        className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-teal py-2.5"
                      >
                        <CheckCircle2 size={14} color="#FFFFFF" />
                        <Text className="text-xs font-bold text-white">
                          Authorize Mandate
                        </Text>
                      </Pressable>
                    ) : null}

                    {isActive ? (
                      <Pressable
                        onPress={() =>
                          debitMutation.mutate({
                            id: m.id,
                            amount: Math.min(m.maxAmount, 50),
                          })
                        }
                        disabled={debitMutation.isPending}
                        className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-teal-soft py-2.5"
                      >
                        <Zap size={14} color={THEME.teal} />
                        <Text className="text-xs font-bold text-teal">
                          Trigger {formatINR(Math.min(m.maxAmount, 50))} Debit
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
