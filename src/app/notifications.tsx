import React from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Sparkles } from "lucide-react-native";
import { profileApi } from "@/lib/api";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME, formatDateTime } from "@/lib/theme";

export default function NotificationsScreen() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => profileApi.getNotifications(),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => profileApi.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => profileApi.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = query.data?.notifications ?? [];

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="Notifications"
        subtitle={`${query.data?.unreadCount ?? 0} unread alerts`}
        showBack
        rightSlot={
          (query.data?.unreadCount ?? 0) > 0 ? (
            <Pressable
              onPress={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="rounded-xl border border-border bg-white px-3 py-2"
            >
              <Text className="text-xs font-bold text-navy">
                Mark all read
              </Text>
            </Pressable>
          ) : null
        }
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 28 }}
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
        {query.isLoading ? (
          <View className="items-center py-16">
            <ActivityIndicator color={THEME.navy} />
          </View>
        ) : notifications.length === 0 ? (
          <View className="items-center rounded-2xl border border-border bg-white p-8">
            <Bell size={28} color={THEME.muted} />
            <Text className="mt-3 text-sm font-bold text-navy">
              You are all caught up
            </Text>
          </View>
        ) : (
          <View className="gap-2.5">
            {notifications.map((n) => {
              const unread = !n.readAt;
              return (
                <Pressable
                  key={n.id}
                  onPress={() => {
                    if (unread) markReadMutation.mutate(n.id);
                  }}
                  className={`rounded-2xl border p-4 ${
                    unread
                      ? "border-teal/35 bg-white"
                      : "border-border bg-white/75"
                  }`}
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-row flex-1 items-center gap-2">
                      <View
                        className={`h-8 w-8 items-center justify-center rounded-xl ${
                          n.category === "motivational"
                            ? "bg-gold-soft"
                            : "bg-teal-soft"
                        }`}
                      >
                        <Sparkles
                          size={15}
                          color={
                            n.category === "motivational"
                              ? THEME.goldDark
                              : THEME.teal
                          }
                        />
                      </View>
                      <Text className="flex-1 text-sm font-extrabold text-navy">
                        {n.title}
                      </Text>
                    </View>
                    {unread ? (
                      <View className="h-2.5 w-2.5 rounded-full bg-gold" />
                    ) : (
                      <CheckCheck size={14} color={THEME.muted} />
                    )}
                  </View>

                  <Text className="mt-2 text-xs leading-5 text-ink-secondary">
                    {n.body}
                  </Text>
                  <Text className="mt-2 text-[11px] text-ink-muted">
                    {formatDateTime(n.sentAt)} ·{" "}
                    <Text className="capitalize">{n.category}</Text>
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
