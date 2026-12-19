import React from "react";
import { Pressable, Text, View } from "react-native";
import { Plus, Sparkles, Target } from "lucide-react-native";
import { ProgressRing } from "@/components/ProgressRing";
import { THEME, formatINR, formatShortDate } from "@/lib/theme";
import type { Goal } from "@/types/api";

interface GoalCardProps {
  goal: Goal;
  onQuickSave?: (goal: Goal) => void;
  onPress?: (goal: Goal) => void;
  compact?: boolean;
}

export function GoalCard({
  goal,
  onQuickSave,
  onPress,
  compact = false,
}: GoalCardProps) {
  const isCompleted = goal.status === "completed" || goal.progressPercent >= 100;

  return (
    <Pressable
      onPress={() => onPress?.(goal)}
      className="rounded-2xl border border-border bg-white p-4 shadow-sm active:opacity-95"
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row flex-1 items-center gap-3">
          <ProgressRing
            percent={goal.progressPercent}
            size={compact ? 52 : 58}
            strokeWidth={5}
            color={isCompleted ? THEME.gold : THEME.teal}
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
          </View>
        </View>

        {onQuickSave && !isCompleted ? (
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

      {goal.nudge ? (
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
