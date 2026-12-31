import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CalendarClock,
  ChevronRight,
  Coins,
  Gift,
  Landmark,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useTranslation } from "@/hooks/useTranslation";
import { THEME } from "@/lib/theme";

const GROW_MODULES = [
  {
    route: "/roundups" as const,
    title: "UPI Spare-Change Round-ups",
    subtitle: "Auto-save ₹1 to ₹99 from every daily UPI spend",
    badge: "Auto Save",
    icon: Coins,
    accentBg: "bg-teal-soft",
    accentColor: THEME.teal,
  },
  {
    route: "/mandates" as const,
    title: "UPI AutoPay Mandates",
    subtitle: "Set daily, weekly, or monthly automated ₹10–₹500 rules",
    badge: "Set & Forget",
    icon: CalendarClock,
    accentBg: "bg-surface-muted",
    accentColor: THEME.navy,
  },
  {
    route: "/holdings" as const,
    title: "Vaults & Digital Gold Holdings",
    subtitle: "Track liquid savings yield & 24K micro-gold allocation",
    badge: "Portfolio",
    icon: Landmark,
    accentBg: "bg-gold-soft",
    accentColor: THEME.goldDark,
  },
  {
    route: "/referrals" as const,
    title: "Refer Friends & Earn ₹50",
    subtitle: "Share your invite code and earn bonus savings streaks",
    badge: "Rewards",
    icon: Gift,
    accentBg: "bg-gold-soft",
    accentColor: THEME.goldDark,
  },
];

export default function GrowHubScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScreenHeader
        title={t("growTitle")}
        subtitle={t("growSubtitle")}
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 28 }}
      >
        <View className="rounded-3xl bg-navy p-5">
          <View className="flex-row items-center gap-2">
            <Sparkles size={16} color={THEME.gold} />
            <Text className="text-xs font-bold uppercase tracking-wider text-gold-light">
              Smart Automation Suite
            </Text>
          </View>
          <Text className="mt-2 text-lg font-extrabold text-white">
            Save without thinking about it
          </Text>
          <Text className="mt-1 text-xs leading-5 text-white/80">
            Combine UPI spare-change round-ups with daily AutoPay mandates to
            protect your streak automatically.
          </Text>
          <Pressable
            onPress={() => router.push("/save-modal")}
            className="mt-4 self-start rounded-xl bg-teal px-4 py-2.5 active:opacity-90"
          >
            <Text className="text-xs font-bold text-white">
              Make Manual Deposit
            </Text>
          </Pressable>
        </View>

        <View className="mt-5 gap-3">
          {GROW_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Pressable
                key={mod.route}
                onPress={() => router.push(mod.route)}
                className="flex-row items-center justify-between rounded-2xl border border-border bg-white p-4 active:opacity-90"
              >
                <View className="flex-row flex-1 items-center gap-3.5 pr-2">
                  <View
                    className={`h-12 w-12 items-center justify-center rounded-2xl ${mod.accentBg}`}
                  >
                    <Icon size={22} color={mod.accentColor} />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-sm font-extrabold text-navy">
                        {mod.title}
                      </Text>
                    </View>
                    <Text className="mt-0.5 text-xs leading-4 text-ink-muted">
                      {mod.subtitle}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="rounded-lg bg-surface px-2 py-1">
                    <Text className="text-[10px] font-bold text-navy">
                      {mod.badge}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={THEME.muted} />
                </View>
              </Pressable>
            );
          })}
        </View>

        <View className="mt-5 flex-row items-center gap-2.5 rounded-2xl border border-border bg-white px-4 py-3.5">
          <ShieldCheck size={18} color={THEME.teal} />
          <Text className="flex-1 text-xs text-ink-secondary">
            Every rupee stays in your control — pause or edit automation rules
            anytime.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
