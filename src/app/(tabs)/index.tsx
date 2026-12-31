import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Bell,
  ChevronRight,
  Flame,
  Plus,
  Snowflake,
  Sparkles,
  Wallet,
} from "lucide-react-native";
import { dashboardApi, profileApi, savingsApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "@/hooks/useTranslation";
import { GoalCard } from "@/components/GoalCard";
import { TransactionRow } from "@/components/TransactionRow";
import { THEME, formatINR } from "@/lib/theme";

const QUICK_SAVE_AMOUNTS = [10, 20, 50, 100] as const;

export default function HomeDashboardScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeQuickAmount, setActiveQuickAmount] = useState<number | null>(
    null
  );

  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => dashboardApi.getDashboard(),
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => profileApi.getNotifications(),
  });

  const quickDepositMutation = useMutation({
    mutationFn: async (amount: number) => {
      setActiveQuickAmount(amount);
      return savingsApi.deposit({ amount });
    },
    onSuccess: async (_, amount) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setToastMsg(`Saved ${formatINR(amount)} to your MicroSave vault!`);
      setTimeout(() => setToastMsg(null), 3500);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["goals"] }),
        queryClient.invalidateQueries({ queryKey: ["savings-history"] }),
        queryClient.invalidateQueries({ queryKey: ["milestones"] }),
      ]);
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError ? err.message : "Could not complete deposit.";
      setToastMsg(msg);
      setTimeout(() => setToastMsg(null), 4000);
    },
    onSettled: () => {
      setActiveQuickAmount(null);
    },
  });

  const data = dashboardQuery.data;
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  const levelProgress = data?.level
    ? Math.min(
        100,
        Math.round((data.totalSaved / Math.max(1, data.level.nextThreshold)) * 100)
      )
    : 0;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={dashboardQuery.isRefetching}
            onRefresh={() => {
              dashboardQuery.refetch();
              notificationsQuery.refetch();
            }}
            tintColor={THEME.navy}
          />
        }
      >
        {/* Top Greeting Bar */}
        <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
          <View className="flex-1 pr-3">
            <Text className="text-xs font-semibold uppercase tracking-wider text-teal">
              {t("greetingPrefix")}, {user?.name?.split(" ")[0] ?? "Saver"}
            </Text>
            <Text className="text-xl font-extrabold text-navy">
              {t("vaultTitle")}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            {data?.level ? (
              <View className="flex-row items-center gap-1 rounded-full bg-gold-soft px-3 py-1.5">
                <Award size={14} color={THEME.goldDark} />
                <Text className="text-xs font-bold text-gold-dark">
                  Lv.{data.level.level} {data.level.name}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => router.push("/notifications")}
              className="relative h-10 w-10 items-center justify-center rounded-xl border border-border bg-white active:opacity-80"
            >
              <Bell size={19} color={THEME.navy} />
              {unreadCount > 0 ? (
                <View className="absolute -right-1 -top-1 min-w-[18px] items-center justify-center rounded-full bg-gold px-1 py-0.5">
                  <Text className="text-[10px] font-extrabold text-navy">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>

        {toastMsg ? (
          <View className="mx-4 mb-3 flex-row items-center gap-2 rounded-2xl bg-teal px-4 py-3">
            <Sparkles size={16} color="#FFFFFF" />
            <Text className="flex-1 text-xs font-bold text-white">
              {toastMsg}
            </Text>
          </View>
        ) : null}

        {dashboardQuery.isLoading ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color={THEME.navy} />
            <Text className="mt-3 text-xs font-medium text-ink-muted">
              Loading your savings dashboard...
            </Text>
          </View>
        ) : dashboardQuery.isError ? (
          <View className="mx-4 rounded-2xl border border-red-200 bg-white p-5">
            <Text className="text-base font-bold text-navy">
              Could not load dashboard
            </Text>
            <Text className="mt-1 text-xs text-ink-muted">
              {dashboardQuery.error instanceof Error
                ? dashboardQuery.error.message
                : "Please pull down to refresh."}
            </Text>
            <Pressable
              onPress={() => dashboardQuery.refetch()}
              className="mt-4 self-start rounded-xl bg-teal px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">Retry</Text>
            </Pressable>
          </View>
        ) : data ? (
          <View className="px-4">
            {/* Hero Balance Card */}
            <View className="rounded-3xl bg-navy p-5 shadow-md">
              <View className="flex-row items-start justify-between">
                <View>
                  <Text className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    {t("totalMicroSavings")}
                  </Text>
                  <Text className="mt-1 text-4xl font-extrabold text-white">
                    {formatINR(data.totalSaved)}
                  </Text>
                  <Text className="mt-1 text-xs font-medium text-teal-soft">
                    {t("savedToday")}: {formatINR(data.todaySaved)}
                  </Text>
                </View>

                <View className="items-end gap-1.5">
                  <View className="flex-row items-center gap-1 rounded-full bg-gold px-3 py-1">
                    <Flame size={14} color={THEME.navyDark} />
                    <Text className="text-xs font-extrabold text-navy-dark">
                      {data.streak.currentStreak}d Streak
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                    <Snowflake size={12} color="#BAE6FD" />
                    <Text className="text-[11px] font-semibold text-white/90">
                      Best {data.streak.longestStreak}d · {data.streak.freezeCount}{" "}
                      freeze
                    </Text>
                  </View>
                </View>
              </View>

              {/* Level Progress */}
              <View className="mt-5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[11px] font-semibold text-white/80">
                    Next level target: {formatINR(data.level.nextThreshold)}
                  </Text>
                  <Text className="text-[11px] font-bold text-gold-light">
                    {levelProgress}%
                  </Text>
                </View>
                <View className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                  <View
                    style={{ width: `${levelProgress}%` }}
                    className="h-full rounded-full bg-gold"
                  />
                </View>
              </View>

              {/* Action Row */}
              <View className="mt-5 flex-row gap-3">
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/save-modal",
                      params: { mode: "deposit" },
                    })
                  }
                  className="min-h-[46px] flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-teal py-2.5 active:opacity-90"
                >
                  <ArrowDownLeft size={17} color="#FFFFFF" />
                  <Text className="text-sm font-bold text-white">
                    {t("addMoney")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/save-modal",
                      params: { mode: "withdraw" },
                    })
                  }
                  className="min-h-[46px] flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-white/15 py-2.5 active:opacity-90"
                >
                  <ArrowUpRight size={17} color="#FFFFFF" />
                  <Text className="text-sm font-bold text-white">
                    {t("withdraw")}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Quick 1-Tap Save */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Wallet size={16} color={THEME.teal} />
                  <Text className="text-sm font-extrabold text-navy">
                    {t("oneTapDailySave")}
                  </Text>
                </View>
                <Text className="text-[11px] font-medium text-ink-muted">
                  {t("instantDeposit")}
                </Text>
              </View>

              <View className="mt-3 flex-row gap-2">
                {QUICK_SAVE_AMOUNTS.map((amt) => {
                  const isBusy =
                    quickDepositMutation.isPending && activeQuickAmount === amt;
                  return (
                    <Pressable
                      key={amt}
                      disabled={quickDepositMutation.isPending}
                      onPress={() => quickDepositMutation.mutate(amt)}
                      className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-teal/25 bg-teal-soft py-2.5 active:opacity-80"
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={THEME.teal} />
                      ) : (
                        <Text className="text-sm font-extrabold text-teal">
                          +₹{amt}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Automation Shortcuts */}
            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={() => router.push("/roundups")}
                className="flex-1 rounded-2xl border border-border bg-white p-3.5 active:opacity-90"
              >
                <Text className="text-xs font-extrabold text-navy">
                  UPI Round-ups
                </Text>
                <Text className="mt-0.5 text-[11px] text-ink-muted">
                  Auto-save spare change
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/mandates")}
                className="flex-1 rounded-2xl border border-border bg-white p-3.5 active:opacity-90"
              >
                <Text className="text-xs font-extrabold text-navy">
                  AutoPay Mandate
                </Text>
                <Text className="mt-0.5 text-[11px] text-ink-muted">
                  Daily ₹10–₹500 rules
                </Text>
              </Pressable>
            </View>

            {/* Active Goals */}
            <View className="mt-6">
              <View className="mb-3 flex-row items-center justify-between">
                <Text className="text-base font-extrabold text-navy">
                  {t("yourSavingsGoals")}
                </Text>
                <Pressable
                  onPress={() => router.push("/(tabs)/goals")}
                  className="flex-row items-center gap-0.5"
                >
                  <Text className="text-xs font-bold text-teal">
                    {t("manage")}
                  </Text>
                  <ChevronRight size={14} color={THEME.teal} />
                </Pressable>
              </View>

              {data.goals.length === 0 ? (
                <Pressable
                  onPress={() => router.push("/(tabs)/goals")}
                  className="items-center rounded-2xl border border-dashed border-border bg-white p-6"
                >
                  <Plus size={22} color={THEME.teal} />
                  <Text className="mt-2 text-sm font-bold text-navy">
                    Create your first goal
                  </Text>
                  <Text className="mt-0.5 text-xs text-ink-muted">
                    Emergency fund, bike, or festival savings
                  </Text>
                </Pressable>
              ) : (
                <View className="gap-3">
                  {data.goals.slice(0, 3).map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      compact
                      onQuickSave={(g) =>
                        router.push({
                          pathname: "/save-modal",
                          params: { mode: "deposit", goalId: g.id },
                        })
                      }
                      onPress={() => router.push("/(tabs)/goals")}
                    />
                  ))}
                </View>
              )}
            </View>

            {/* Milestones Summary Pill */}
            <Pressable
              onPress={() => router.push("/(tabs)/activity")}
              className="mt-5 flex-row items-center justify-between rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3.5"
            >
              <View className="flex-row items-center gap-2.5">
                <Award size={20} color={THEME.goldDark} />
                <View>
                  <Text className="text-sm font-extrabold text-navy">
                    {data.unlockedMilestonesCount} {t("milestonesUnlocked")}
                  </Text>
                  <Text className="text-xs text-ink-secondary">
                    Tap to view badges & streak rewards
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={THEME.goldDark} />
            </Pressable>

            {/* Recent Transactions */}
            <View className="mt-6 rounded-2xl border border-border bg-white p-4">
              <View className="mb-1 flex-row items-center justify-between">
                <Text className="text-base font-extrabold text-navy">
                  {t("recentActivity")}
                </Text>
                <Pressable
                  onPress={() => router.push("/(tabs)/activity")}
                  className="flex-row items-center gap-0.5"
                >
                  <Text className="text-xs font-bold text-teal">
                    {t("seeAll")}
                  </Text>
                  <ChevronRight size={14} color={THEME.teal} />
                </Pressable>
              </View>

              {data.recentTransactions.length === 0 ? (
                <Text className="py-4 text-center text-xs text-ink-muted">
                  No transactions yet. Tap +₹10 above to start!
                </Text>
              ) : (
                data.recentTransactions
                  .slice(0, 5)
                  .map((tx) => <TransactionRow key={tx.id} tx={tx} />)
              )}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
