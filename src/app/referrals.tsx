import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Gift, Share2, Users } from "lucide-react-native";
import { referralsApi } from "@/lib/api";
import { PreviewBanner } from "@/components/PreviewBanner";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatINR } from "@/lib/theme";

export default function ReferralsScreen() {
  const [friendCode, setFriendCode] = useState("");
  const [applyMsg, setApplyMsg] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["referrals"],
    queryFn: () => referralsApi.getSummary(),
  });

  const applyMutation = useMutation({
    mutationFn: () => referralsApi.applyCode(friendCode.trim()),
    onSuccess: (res) => {
      setApplyMsg(res.data.message);
      setFriendCode("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    },
  });

  const summary = query.data?.data;
  const isPreview = query.data ? !query.data.live : false;

  const handleShare = async () => {
    if (!summary) return;
    await Share.share({
      message: `Start saving ₹10 daily with me on MicroSave! Use my code ${summary.code} and unlock bonus rewards: ${summary.shareUrl}`,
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
      >
        <PreviewBanner visible={isPreview} featureName="Referrals" />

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
                  Earn ₹50 Per Friend
                </Text>
              </View>
              <Text className="mt-2 text-xl font-extrabold text-white">
                Share MicroSave, grow together
              </Text>
              <Text className="mt-1 text-xs text-white/75">
                Both you and your friend earn a bonus when they make their first
                3 daily saves.
              </Text>

              <View className="mt-5 flex-row items-center justify-between rounded-2xl border border-gold/50 bg-white/10 px-4 py-3">
                <View>
                  <Text className="text-[10px] font-bold uppercase text-white/70">
                    Your Invite Code
                  </Text>
                  <Text className="text-xl font-black tracking-widest text-gold-light">
                    {summary.code}
                  </Text>
                </View>

                <Pressable
                  onPress={handleShare}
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
                  {summary.successfulReferrals}/{summary.totalInvited}
                </Text>
                <Text className="text-xs text-ink-muted">Friends Joined</Text>
              </View>
              <View className="flex-1 rounded-2xl border border-border bg-white p-4">
                <Gift size={18} color={THEME.goldDark} />
                <Text className="mt-2 text-xl font-extrabold text-navy">
                  {formatINR(summary.earnedBonus)}
                </Text>
                <Text className="text-xs text-ink-muted">
                  Earned ({formatINR(summary.pendingBonus)} pending)
                </Text>
              </View>
            </View>

            {/* Apply Invite Code */}
            <View className="mt-4 rounded-2xl border border-border bg-white p-4">
              <Text className="text-sm font-extrabold text-navy">
                Have a friend&apos;s code?
              </Text>
              <View className="mt-3 flex-row gap-2">
                <TextInput
                  value={friendCode}
                  onChangeText={setFriendCode}
                  placeholder="Enter code (e.g. SAVE50)"
                  autoCapitalize="characters"
                  className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-bold text-navy"
                />
                <Pressable
                  onPress={() => applyMutation.mutate()}
                  disabled={!friendCode.trim() || applyMutation.isPending}
                  className="items-center justify-center rounded-xl bg-teal px-4 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">Apply</Text>
                </Pressable>
              </View>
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
