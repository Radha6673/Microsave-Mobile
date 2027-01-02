import React from "react";
import { Pressable, Text, View } from "react-native";
import { Pencil, Plus, Sparkles, Target } from "lucide-react-native";
import { ProgressRing } from "@/components/ProgressRing";
import { THEME, formatINR, formatShortDate } from "@/lib/theme";
import type { Goal } from "@/types/api";

interface GoalCardProps {
  goal: Goal;
  onQuickSave?: (goal: Goal) => void;
  onEdit?: (goal: Goal) => void;
  onPress?: (goal: Goal) => void;
  compact?: boolean;
}

export function GoalCard({
  goal,
  onQuickSave,
  onEdit,
  onPress,
  compact = false,
}: GoalCardProps) {
  const isCompleted = goal.status === "completed" || goal.progressPercent >= 100;
  const isPaused = goal.status === "paused";
  const isArchived = goal.status === "archived";

  return (
    <Pressable
      onPress={() => (onPress ?? onEdit)?.(goal)}
      className={`rounded-2xl border border-border bg-white p-4 shadow-sm active:opacity-95 ${
        isArchived ? "opacity-75" : ""
      }`}
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row flex-1 items-center gap-3">
          <ProgressRing
            percent={goal.progressPercent}
            size={compact ? 52 : 58}
            strokeWidth={5}
            color={
              isCompleted
                ? THEME.gold
                : isPaused || isArchived
                  ? THEME.muted
                  : THEME.teal
            }
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Target size={14} color={THEME.navy} />
              <Text
                numberOfLines={1}
                className="flex-1 text-base font-bold text-ink"
              >
                {goal.title}
              </Text>
            </View>
            <Text className="mt-0.5 text-sm font-semibold text-navy">
              {formatINR(goal.savedAmount)}{" "}
              <Text className="font-normal text-ink-muted">
                of {formatINR(goal.targetAmount)}
              </Text>
            </Text>
            {!compact && goal.projectedDate ? (
              <Text className="mt-0.5 text-xs text-ink-muted">
                Est. completion: {formatShortDate(goal.projectedDate)}
              </Text>
            ) : null}

            {!compact && (goal.isDefault || isPaused || isArchived) ? (
              <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                {goal.isDefault ? (
                  <View className="rounded-full bg-teal-soft px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-teal">
                      Default
                    </Text>
                  </View>
                ) : null}
                {isPaused ? (
                  <View className="rounded-full bg-gold-soft px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-gold-dark">
                      Paused
                    </Text>
                  </View>
                ) : null}
                {isArchived ? (
                  <View className="rounded-full bg-surface px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-ink-muted">
                      Archived
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          {onEdit && !compact ? (
            <Pressable
              onPress={() => onEdit(goal)}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface active:opacity-80"
            >
              <Pencil size={15} color={THEME.navy} />
            </Pressable>
          ) : null}

          {onQuickSave && !isCompleted && !isPaused && !isArchived ? (
            <Pressable
              onPress={() => onQuickSave(goal)}
              hitSlop={8}
              className="flex-row items-center gap-1 rounded-xl bg-teal px-3 py-2 active:opacity-85"
            >
              <Plus size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">Save</Text>
            </Pressable>
          ) : isCompleted ? (
            <View className="rounded-xl bg-gold-soft px-3 py-1.5">
              <Text className="text-xs font-bold text-gold-dark">Achieved</Text>
            </View>
          ) : null}
        </View>
      </View>

      {goal.nudge && !isArchived ? (
        <View className="mt-3 flex-row items-center gap-1.5 rounded-xl bg-surface px-3 py-2">
          <Sparkles size={13} color={THEME.goldDark} />
          <Text className="flex-1 text-xs font-medium text-ink-secondary">
            {goal.nudge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
