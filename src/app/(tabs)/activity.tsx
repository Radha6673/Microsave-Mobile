import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Award, CheckCircle2, History, Lock } from "lucide-react-native";
import { dashboardApi, savingsApi } from "@/lib/api";
import { useTranslation } from "@/hooks/useTranslation";
import { ScreenHeader } from "@/components/ScreenHeader";
import { TransactionRow } from "@/components/TransactionRow";
import { THEME, formatShortDate } from "@/lib/theme";

export default function ActivityScreen() {
  const { t } = useTranslation();
  const [section, setSection] = useState<"transactions" | "milestones">(
    "transactions"
  );
  const [txFilter, setTxFilter] = useState<"all" | "deposit" | "withdraw">(
    "all"
  );

  const historyQuery = useQuery({
    queryKey: ["savings-history"],
    queryFn: () => savingsApi.getHistory(1, 50),
  });

  const milestonesQuery = useQuery({
    queryKey: ["milestones"],
    queryFn: () => dashboardApi.getMilestones(),
  });

  const transactions = useMemo(() => {
    const list = historyQuery.data?.transactions ?? [];
    if (txFilter === "all") return list;
    return list.filter((t) => t.type === txFilter);
  }, [historyQuery.data, txFilter]);

  const milestones = milestonesQuery.data?.milestones ?? [];
  const achievedCount = milestones.filter((m) => m.achieved).length;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScreenHeader
        title={t("activityTitle")}
        subtitle={t("activitySubtitle")}
      />

      {/* Top Segmented Switch */}
      <View className="mx-4 mb-3 flex-row rounded-2xl border border-border bg-white p-1">
        <Pressable
          onPress={() => setSection("transactions")}
          className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
            section === "transactions" ? "bg-navy" : ""
          }`}
        >
          <History
            size={15}
            color={section === "transactions" ? "#FFFFFF" : THEME.muted}
          />
          <Text
            className={`text-xs font-bold ${
              section === "transactions" ? "text-white" : "text-ink-secondary"
            }`}
          >
            {t("transactions")}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSection("milestones")}
          className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
            section === "milestones" ? "bg-navy" : ""
          }`}
        >
          <Award
            size={15}
            color={section === "milestones" ? THEME.gold : THEME.muted}
          />
          <Text
            className={`text-xs font-bold ${
              section === "milestones" ? "text-white" : "text-ink-secondary"
            }`}
          >
            {t("milestones")} ({achievedCount}/{milestones.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={
              historyQuery.isRefetching || milestonesQuery.isRefetching
            }
            onRefresh={() => {
              historyQuery.refetch();
              milestonesQuery.refetch();
            }}
            tintColor={THEME.navy}
          />
        }
      >
        {section === "transactions" ? (
          <>
            <View className="mb-3 flex-row gap-2">
              {(["all", "deposit", "withdraw"] as const).map((tab) => {
                const selected = txFilter === tab;
                return (
                  <Pressable
                    key={tab}
                    onPress={() => setTxFilter(tab)}
                    className={`rounded-full px-3.5 py-1.5 ${
                      selected
                        ? "bg-teal"
                        : "border border-border bg-white"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold capitalize ${
                        selected ? "text-white" : "text-ink-secondary"
                      }`}
                    >
                      {tab}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="rounded-2xl border border-border bg-white px-4 py-2">
              {historyQuery.isLoading ? (
                <View className="items-center py-12">
                  <ActivityIndicator color={THEME.navy} />
                </View>
              ) : transactions.length === 0 ? (
                <Text className="py-10 text-center text-xs text-ink-muted">
                  No matching transactions found.
                </Text>
              ) : (
                transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} />)
              )}
            </View>
          </>
        ) : (
          <View className="gap-3">
            {milestonesQuery.isLoading ? (
              <View className="items-center py-12">
                <ActivityIndicator color={THEME.navy} />
              </View>
            ) : (
              milestones.map((m) => (
                <View
                  key={m.id}
                  className={`flex-row items-center gap-3.5 rounded-2xl border p-4 ${
                    m.achieved
                      ? "border-gold/50 bg-white"
                      : "border-border bg-white/70 opacity-75"
                  }`}
                >
                  <View
                    className={`h-12 w-12 items-center justify-center rounded-2xl ${
                      m.achieved ? "bg-gold-soft" : "bg-surface"
                    }`}
                  >
                    <Text className="text-2xl">{m.badge}</Text>
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-sm font-extrabold text-navy">
                        {m.title}
                      </Text>
                      {m.achieved ? (
                        <CheckCircle2 size={14} color={THEME.teal} />
                      ) : (
                        <Lock size={13} color={THEME.muted} />
                      )}
                    </View>
                    <Text className="mt-0.5 text-xs text-ink-secondary">
                      {m.description}
                    </Text>
                    {m.achieved && m.achievedAt ? (
                      <Text className="mt-1 text-[11px] font-semibold text-teal">
                        Unlocked {formatShortDate(m.achievedAt)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
