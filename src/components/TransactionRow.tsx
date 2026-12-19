import React from "react";
import { Text, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight, Coins } from "lucide-react-native";
import { THEME, formatDateTime, formatINR } from "@/lib/theme";
import type { SavingsTransaction } from "@/types/api";

interface TransactionRowProps {
  tx: SavingsTransaction;
}

export function TransactionRow({ tx }: TransactionRowProps) {
  const isWithdraw = tx.type === "withdraw";
  const isRoundup = tx.type === "roundup";

  const iconBg = isWithdraw
    ? "bg-red-50"
    : isRoundup
      ? "bg-gold-soft"
      : "bg-teal-soft";

  const title = isWithdraw
    ? "Withdrawal"
    : isRoundup
      ? "Spare-change Round-up"
      : "Micro Save Deposit";

  return (
    <View className="flex-row items-center justify-between border-b border-border/70 py-3 last:border-b-0">
      <View className="flex-row flex-1 items-center gap-3 pr-2">
        <View
          className={`h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}
        >
          {isWithdraw ? (
            <ArrowUpRight size={18} color={THEME.danger} />
          ) : isRoundup ? (
            <Coins size={18} color={THEME.goldDark} />
          ) : (
            <ArrowDownLeft size={18} color={THEME.teal} />
          )}
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-sm font-semibold text-ink">
            {tx.goalTitle ? `${title} · ${tx.goalTitle}` : title}
          </Text>
          <Text className="mt-0.5 text-xs text-ink-muted">
            {formatDateTime(tx.createdAt)} ·{" "}
            <Text className="capitalize">{tx.status}</Text>
          </Text>
        </View>
      </View>

      <Text
        className={`text-sm font-bold ${
          isWithdraw ? "text-red-600" : "text-teal"
        }`}
      >
        {isWithdraw ? "-" : "+"}
        {formatINR(tx.amount)}
      </Text>
    </View>
  );
}
