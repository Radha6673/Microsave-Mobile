import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Plus, Target, X } from "lucide-react-native";
import { goalsApi, ApiError } from "@/lib/api";
import { useTranslation } from "@/hooks/useTranslation";
import { GoalCard } from "@/components/GoalCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR } from "@/lib/theme";

const GOAL_TEMPLATES = [
  { key: "emergency", label: "Emergency Fund", amount: 5000 },
  { key: "bike", label: "Bike Fund", amount: 25000 },
  { key: "gold", label: "Gold Coin", amount: 10000 },
  { key: "education", label: "Skill Course", amount: 8000 },
  { key: "custom", label: "Custom Goal", amount: 3000 },
] as const;

export default function GoalsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [template, setTemplate] = useState<string>("emergency");
  const [title, setTitle] = useState("Emergency Fund");
  const [targetAmount, setTargetAmount] = useState("5000");
  const [formError, setFormError] = useState<string | null>(null);

  const goalsQuery = useQuery({
    queryKey: ["goals"],
    queryFn: () => goalsApi.list(),
  });

  const createGoalMutation = useMutation({
    mutationFn: () =>
      goalsApi.create({
        title: title.trim(),
        targetAmount: Number(targetAmount),
        template,
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalOpen(false);
      setFormError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["goals"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : "Could not create goal."
      );
    },
  });

  const goals = useMemo(() => goalsQuery.data?.goals ?? [], [goalsQuery.data]);
  const filteredGoals = useMemo(() => {
    if (filter === "all") return goals;
    if (filter === "completed") {
      return goals.filter(
        (g) => g.status === "completed" || g.progressPercent >= 100
      );
    }
    return goals.filter(
      (g) => g.status !== "completed" && g.progressPercent < 100
    );
  }, [goals, filter]);

  const totalGoalTarget = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalGoalSaved = goals.reduce((acc, g) => acc + g.savedAmount, 0);

  const handleCreateSubmit = () => {
    setFormError(null);
    const num = Number(targetAmount);
    if (!title.trim()) {
      setFormError("Please enter a goal title.");
      return;
    }
    if (!Number.isFinite(num) || num < 100) {
      setFormError("Target amount should be at least ₹100.");
      return;
    }
    createGoalMutation.mutate();
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScreenHeader
        title={t("goalsTitle")}
        subtitle={t("goalsSubtitle")}
        rightSlot={
          <Pressable
            onPress={() => setModalOpen(true)}
            className="flex-row items-center gap-1 rounded-xl bg-teal px-3.5 py-2.5 active:opacity-90"
          >
            <Plus size={16} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">
              {t("newGoal")}
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={
          <RefreshControl
            refreshing={goalsQuery.isRefetching}
            onRefresh={() => {
              void goalsQuery.refetch();
            }}
            tintColor={THEME.navy}
          />
        }
      >
        {/* Overview Summary */}
        <View className="rounded-2xl bg-navy p-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-medium text-white/75">
                Saved Across {goals.length} Goal{goals.length === 1 ? "" : "s"}
              </Text>
              <Text className="mt-1 text-2xl font-extrabold text-white">
                {formatINR(totalGoalSaved)}{" "}
                <Text className="text-sm font-normal text-white/70">
                  / {formatINR(totalGoalTarget)}
                </Text>
              </Text>
            </View>
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
              <Target size={22} color={THEME.gold} />
            </View>
          </View>
        </View>

        {/* Filter Chips */}
        <View className="my-4 flex-row gap-2">
          {(["all", "active", "completed"] as const).map((tab) => {
            const selected = filter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                className={`rounded-full px-4 py-2 ${
                  selected
                    ? "bg-navy"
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

        {goalsQuery.isLoading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color={THEME.navy} />
          </View>
        ) : filteredGoals.length === 0 ? (
          <View className="items-center rounded-2xl border border-dashed border-border bg-white p-8">
            <Target size={28} color={THEME.teal} />
            <Text className="mt-3 text-base font-bold text-navy">
              No goals in this view
            </Text>
            <Text className="mt-1 text-center text-xs text-ink-muted">
              Create a MicroSave goal and allocate daily ₹10–₹100 deposits.
            </Text>
            <Pressable
              onPress={() => setModalOpen(true)}
              className="mt-4 rounded-xl bg-teal px-5 py-2.5"
            >
              <Text className="text-xs font-bold text-white">Create Goal</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-3">
            {filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onQuickSave={(g) =>
                  router.push({
                    pathname: "/save-modal",
                    params: { mode: "deposit", goalId: g.id },
                  })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create Goal Modal */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/45">
          <View className="rounded-t-3xl bg-surface px-5 pb-8 pt-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-extrabold text-navy">
                Create Savings Goal
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-white"
              >
                <X size={18} color={THEME.navy} />
              </Pressable>
            </View>

            <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Pick a Template
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-2"
              contentContainerStyle={{ gap: 8 }}
            >
              {GOAL_TEMPLATES.map((item) => {
                const selected = template === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => {
                      setTemplate(item.key);
                      if (item.key !== "custom") setTitle(item.label);
                      setTargetAmount(String(item.amount));
                    }}
                    className={`rounded-xl border px-3.5 py-2 ${
                      selected
                        ? "border-teal bg-teal-soft"
                        : "border-border bg-white"
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selected ? "text-teal" : "text-ink-secondary"
                      }`}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {formError ? (
              <View className="mt-3 rounded-xl bg-red-50 px-3 py-2">
                <Text className="text-xs font-medium text-red-700">
                  {formError}
                </Text>
              </View>
            ) : null}

            <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Goal Title
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Diwali Gift Fund"
              placeholderTextColor="#94A3B8"
              className="mt-1.5 rounded-2xl border border-border bg-white px-4 py-3 text-base font-semibold text-ink"
            />

            <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Target Amount (₹)
            </Text>
            <TextInput
              value={targetAmount}
              onChangeText={(t) => setTargetAmount(t.replace(/\D/g, ""))}
              keyboardType="number-pad"
              placeholder="5000"
              placeholderTextColor="#94A3B8"
              className="mt-1.5 rounded-2xl border border-border bg-white px-4 py-3 text-base font-bold text-navy"
            />

            <Pressable
              onPress={handleCreateSubmit}
              disabled={createGoalMutation.isPending}
              className="mt-6 min-h-[52px] items-center justify-center rounded-2xl bg-teal py-3.5 active:opacity-90"
            >
              {createGoalMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-base font-bold text-white">
                  Create Goal
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
