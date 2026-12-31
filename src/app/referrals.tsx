import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Gift, Share2, Snowflake, Users } from "lucide-react-native";
import { ApiError, referralsApi } from "@/lib/api";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME } from "@/lib/theme";
import type { ReferralsResponse } from "@/types/api";

export default function ReferralsScreen() {
  const queryClient = useQueryClient();
  const [friendCode, setFriendCode] = useState("");
  const [applyMsg, setApplyMsg] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["referrals"],
    queryFn: () => referralsApi.getOverview(),
  });

  const applyMutation = useMutation({
    mutationFn: () => referralsApi.applyCode(friendCode.trim()),
    onSuccess: (res) => {
      queryClient.setQueryData<ReferralsResponse>(["referrals"], {
        referralCode: res.referralCode,
        stats: res.stats,
        appliedReferral: res.appliedReferral,
        referrals: res.referrals,
      });
      setApplyMsg(res.message);
      setFriendCode("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
    onError: (err) => {
      setApplyMsg(
        err instanceof ApiError ? err.message : "Could not apply referral code."
      );
    },
  });

  const summary = query.data;

  const handleShare = async () => {
    if (!summary) return;
    await Share.share({
      message: `Start saving ₹10 daily with me on MicroSave! Use my referral code ${summary.referralCode} and earn streak freeze rewards!`,
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="Refer & Earn"
        subtitle="Invite friends to start saving daily"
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
        {query.isLoading || !summary ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : (
          <>
            <View className="rounded-3xl bg-navy p-5">
              <View className="flex-row items-center gap-2">
                <Gift size={18} color={THEME.gold} />
                <Text className="text-xs font-bold uppercase tracking-wider text-gold-light">
                  Earn Streak Freezes
                </Text>
              </View>
              <Text className="mt-2 text-xl font-extrabold text-white">
                Share MicroSave, grow together
              </Text>
              <Text className="mt-1 text-xs text-white/75">
                Invite friends to save daily and unlock streak freeze shields
                for both of you.
              </Text>

              <View className="mt-5 flex-row items-center justify-between rounded-2xl border border-gold/50 bg-white/10 px-4 py-3">
                <View>
                  <Text className="text-[10px] font-bold uppercase text-white/70">
                    Your Invite Code
                  </Text>
                  <Text className="text-xl font-black tracking-widest text-gold-light">
                    {summary.referralCode}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    void handleShare();
                  }}
                  className="flex-row items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5"
                >
                  <Share2 size={15} color={THEME.navyDark} />
                  <Text className="text-xs font-extrabold text-navy-dark">
                    Share
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Stats Row */}
            <View className="mt-4 flex-row gap-3">
              <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                <Users size={18} color={THEME.teal} />
                <Text className="mt-2 text-xl font-extrabold text-navy">
                  {summary.stats.rewardedCount}/{summary.stats.totalReferred}
                </Text>
                <Text className="text-xs text-ink-muted">
                  Rewarded ({summary.stats.pendingCount} pending)
                </Text>
              </View>
              <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                <Snowflake size={18} color={THEME.goldDark} />
                <Text className="mt-2 text-xl font-extrabold text-navy">
                  {summary.stats.freezesEarned}
                </Text>
                <Text className="text-xs text-ink-muted">
                  Streak Freezes Earned
                </Text>
              </View>
            </View>

            {/* Apply Invite Code */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <Text className="text-sm font-extrabold text-navy">
                Have a friend&apos;s code?
              </Text>
              {summary.appliedReferral?.code ? (
                <Text className="mt-2 text-xs font-semibold text-teal">
                  Applied referral code: {summary.appliedReferral.code} (
                  {summary.appliedReferral.status ?? "active"})
                </Text>
              ) : (
                <View className="mt-3 flex-row gap-2">
                  <TextInput
                    value={friendCode}
                    onChangeText={setFriendCode}
                    placeholder="Enter referral code"
                    autoCapitalize="characters"
                    className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-navy"
                  />
                  <Pressable
                    onPress={() => applyMutation.mutate()}
                    disabled={!friendCode.trim() || applyMutation.isPending}
                    className="items-center justify-center rounded-xl bg-teal px-4 py-2.5"
                  >
                    {applyMutation.isPending ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text className="text-xs font-bold text-white">
                        Apply
                      </Text>
                    )}
                  </Pressable>
                </View>
              )}
              {applyMsg ? (
                <Text className="mt-2.5 text-xs font-semibold text-teal">
                  {applyMsg}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
