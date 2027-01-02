import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  Archive,
  Check,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  X,
} from "lucide-react-native";
import { goalsApi, ApiError } from "@/lib/api";
import { useTranslation } from "@/hooks/useTranslation";
import { GoalCard } from "@/components/GoalCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR } from "@/lib/theme";
import type { Goal } from "@/types/api";

const GOAL_TEMPLATES = [
  { key: "emergency", label: "Emergency Fund", amount: 5000 },
  { key: "bike", label: "Bike Fund", amount: 25000 },
  { key: "gold", label: "Gold Coin", amount: 10000 },
  { key: "education", label: "Skill Course", amount: 8000 },
  { key: "custom", label: "Custom Goal", amount: 3000 },
] as const;

type GoalFilter = "all" | "active" | "paused" | "completed" | "archived";

export default function GoalsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const [filter, setFilter] = useState<GoalFilter>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [template, setTemplate] = useState<string>("emergency");
  const [title, setTitle] = useState("Emergency Fund");
  const [targetAmount, setTargetAmount] = useState("5000");
  const [isDefault, setIsDefault] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const goalsQuery = useQuery({
    queryKey: ["goals"],
    queryFn: () => goalsApi.list(),
  });

  const invalidateGoalQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["goals"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const createGoalMutation = useMutation({
    mutationFn: () =>
      goalsApi.create({
        title: title.trim(),
        targetAmount: Number(targetAmount),
        template,
        isDefault,
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalOpen(false);
      setFormError(null);
      showToast("Goal created!");
      await invalidateGoalQueries();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : "Could not create goal."
      );
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: (payload: {
      goalId: string;
      patch: {
        title?: string;
        targetAmount?: number;
        isDefault?: boolean;
        status?: "active" | "paused" | "archived";
      };
      feedback: string;
    }) => goalsApi.update(payload.goalId, payload.patch),
    onSuccess: async (_, vars) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalOpen(false);
      setEditingGoal(null);
      setConfirmArchive(false);
      setFormError(null);
      showToast(vars.feedback);
      await invalidateGoalQueries();
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiError ? err.message : "Could not update goal."
      );
    },
  });

  const goals = useMemo(() => goalsQuery.data?.goals ?? [], [goalsQuery.data]);
  const filteredGoals = useMemo(() => {
    if (filter === "archived") {
      return goals.filter((g) => g.status === "archived");
    }
    const visible = goals.filter((g) => g.status !== "archived");
    if (filter === "all") return visible;
    if (filter === "paused") {
      return visible.filter((g) => g.status === "paused");
    }
    if (filter === "completed") {
      return visible.filter(
        (g) => g.status === "completed" || g.progressPercent >= 100
      );
    }
    return visible.filter(
      (g) =>
        g.status !== "completed" &&
        g.status !== "paused" &&
        g.progressPercent < 100
    );
  }, [goals, filter]);

  const activeGoals = goals.filter((g) => g.status !== "archived");
  const totalGoalTarget = activeGoals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalGoalSaved = activeGoals.reduce((acc, g) => acc + g.savedAmount, 0);

  const openCreateModal = () => {
    setEditingGoal(null);
    setTemplate("emergency");
    setTitle("Emergency Fund");
    setTargetAmount("5000");
    setIsDefault(false);
    setConfirmArchive(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setTemplate(goal.template || "custom");
    setTitle(goal.title);
    setTargetAmount(String(goal.targetAmount));
    setIsDefault(Boolean(goal.isDefault));
    setConfirmArchive(false);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSubmit = () => {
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

    if (editingGoal) {
      updateGoalMutation.mutate({
        goalId: editingGoal.id,
        patch: {
          title: title.trim(),
          targetAmount: num,
          isDefault,
        },
        feedback: "Goal updated!",
      });
      return;
    }
    createGoalMutation.mutate();
  };

  const busy = createGoalMutation.isPending || updateGoalMutation.isPending;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScreenHeader
        title={t("goalsTitle")}
        subtitle={t("goalsSubtitle")}
        rightSlot={
          <Pressable
            onPress={openCreateModal}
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
        {toastMsg ? (
          <View className="mb-3 flex-row items-center gap-2 rounded-2xl bg-teal px-4 py-3">
            <Check size={16} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">{toastMsg}</Text>
          </View>
        ) : null}

        {/* Overview Summary */}
        <View className="rounded-2xl bg-navy p-4">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-medium text-white/75">
                Saved Across {activeGoals.length} Goal
                {activeGoals.length === 1 ? "" : "s"}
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="my-4"
          contentContainerStyle={{ gap: 8 }}
        >
          {(["all", "active", "paused", "completed", "archived"] as const).map(
            (tab) => {
              const selected = filter === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setFilter(tab)}
                  className={`rounded-full px-4 py-2 ${
                    selected ? "bg-navy" : "border border-border bg-white"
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
            }
          )}
        </ScrollView>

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
              {filter === "archived"
                ? "Archived goals will appear here."
                : "Create a MicroSave goal and allocate daily ₹10–₹100 deposits."}
            </Text>
            {filter !== "archived" ? (
              <Pressable
                onPress={openCreateModal}
                className="mt-4 rounded-xl bg-teal px-5 py-2.5"
              >
                <Text className="text-xs font-bold text-white">
                  {t("createGoal")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View className="gap-3">
            {filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={openEditModal}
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

      {/* Create / Edit Goal Modal */}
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
                {editingGoal ? t("editGoal") : t("createGoal")}
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-white"
              >
                <X size={18} color={THEME.navy} />
              </Pressable>
            </View>

            {!editingGoal ? (
              <>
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
              </>
            ) : null}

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
              onChangeText={(val) => setTargetAmount(val.replace(/\D/g, ""))}
              keyboardType="number-pad"
              placeholder="5000"
              placeholderTextColor="#94A3B8"
              className="mt-1.5 rounded-2xl border border-border bg-white px-4 py-3 text-base font-bold text-navy"
            />

            <View className="mt-4 flex-row items-center justify-between rounded-2xl border border-border bg-white px-4 py-3">
              <View className="flex-1 pr-3">
                <Text className="text-sm font-bold text-navy">
                  {t("defaultGoal")}
                </Text>
                <Text className="text-xs text-ink-muted">
                  Prioritize this goal for quick deposits
                </Text>
              </View>
              <Switch
                value={isDefault}
                onValueChange={setIsDefault}
                trackColor={{ false: "#CBD5E1", true: THEME.teal }}
                thumbColor="#FFFFFF"
              />
            </View>

            <Pressable
              onPress={handleSaveSubmit}
              disabled={busy}
              className="mt-5 min-h-[52px] items-center justify-center rounded-2xl bg-teal py-3.5 active:opacity-90"
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-base font-bold text-white">
                  {editingGoal ? t("saveChanges") : t("createGoal")}
                </Text>
              )}
            </Pressable>

            {editingGoal ? (
              <View className="mt-3 flex-row gap-2.5">
                {editingGoal.status !== "archived" ? (
                  <>
                    <Pressable
                      disabled={busy}
                      onPress={() =>
                        updateGoalMutation.mutate({
                          goalId: editingGoal.id,
                          patch: {
                            status:
                              editingGoal.status === "paused"
                                ? "active"
                                : "paused",
                          },
                          feedback:
                            editingGoal.status === "paused"
                              ? "Goal resumed!"
                              : "Goal paused!",
                        })
                      }
                      className="min-h-[46px] flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-border bg-white py-3 active:opacity-85"
                    >
                      {editingGoal.status === "paused" ? (
                        <Play size={15} color={THEME.teal} />
                      ) : (
                        <Pause size={15} color={THEME.goldDark} />
                      )}
                      <Text className="text-xs font-extrabold text-navy">
                        {editingGoal.status === "paused"
                          ? t("resumeGoal")
                          : t("pauseGoal")}
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={busy}
                      onPress={() => {
                        if (!confirmArchive) {
                          setConfirmArchive(true);
                          return;
                        }
                        updateGoalMutation.mutate({
                          goalId: editingGoal.id,
                          patch: { status: "archived" },
                          feedback: "Goal archived!",
                        });
                      }}
                      className={`min-h-[46px] flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border py-3 active:opacity-85 ${
                        confirmArchive
                          ? "border-red-600 bg-red-600"
                          : "border-red-200 bg-red-50"
                      }`}
                    >
                      <Archive
                        size={15}
                        color={confirmArchive ? "#FFFFFF" : THEME.danger}
                      />
                      <Text
                        className={`text-xs font-extrabold ${
                          confirmArchive ? "text-white" : "text-red-600"
                        }`}
                      >
                        {confirmArchive ? "Confirm Archive" : t("archiveGoal")}
                      </Text>
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    disabled={busy}
                    onPress={() =>
                      updateGoalMutation.mutate({
                        goalId: editingGoal.id,
                        patch: { status: "active" },
                        feedback: "Goal restored to active!",
                      })
                    }
                    className="min-h-[46px] flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-teal bg-teal-soft py-3 active:opacity-85"
                  >
                    <RotateCcw size={15} color={THEME.teal} />
                    <Text className="text-xs font-extrabold text-teal">
                      {t("restoreGoal")}
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
