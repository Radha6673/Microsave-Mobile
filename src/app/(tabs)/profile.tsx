import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  BellRing,
  Check,
  ChevronRight,
  Globe,
  LogOut,
  ShieldCheck,
  Terminal,
  User as UserIcon,
} from "lucide-react-native";
import { profileApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "@/hooks/useTranslation";
import { registerForPushNotificationsAsync } from "@/lib/notifications";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME } from "@/lib/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, setUserLocal, logout } = useAuth();
  const { t } = useTranslation();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [languageDraft, setLanguageDraft] = useState<"en" | "hi" | null>(null);
  const [reminderEnabledDraft, setReminderEnabledDraft] = useState<
    boolean | null
  >(null);
  const [reminderTimeDraft, setReminderTimeDraft] = useState<string | null>(
    null
  );
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const name = nameDraft ?? user?.name ?? "";
  const language: "en" | "hi" =
    languageDraft ?? (user?.language === "hi" ? "hi" : "en");
  const reminderEnabled =
    reminderEnabledDraft ?? user?.reminder?.enabled ?? true;
  const reminderTime = reminderTimeDraft ?? user?.reminder?.time ?? "20:00";

  const updateMutation = useMutation({
    mutationFn: () =>
      profileApi.updateMe({
        name: name.trim() || undefined,
        language,
        reminder: {
          enabled: reminderEnabled,
          time: reminderTime,
          categories: user?.reminder?.categories ?? {
            promotional: true,
            reminders: true,
            transactional: true,
          },
        },
      }),
    onSuccess: async (res) => {
      setUserLocal(res.user);
      setNameDraft(null);
      setLanguageDraft(null);
      setReminderEnabledDraft(null);
      setReminderTimeDraft(null);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSaveFeedback("Profile & reminder settings saved!");
      setTimeout(() => setSaveFeedback(null), 3000);
    },
    onError: (err) => {
      setSaveFeedback(
        err instanceof ApiError ? err.message : "Could not save changes."
      );
    },
  });

  const handleEnablePush = async () => {
    const result = await registerForPushNotificationsAsync();
    setPushStatusMsg(result.message);
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to log out of MicroSave?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <ScreenHeader
        title={t("profileTitle")}
        subtitle={t("profileSubtitle")}
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* User Identity Card */}
        <View className="flex-row items-center gap-3.5 rounded-3xl bg-navy p-5">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-teal">
            <UserIcon size={26} color="#FFFFFF" />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-extrabold text-white">
              {user?.name ?? "MicroSave Saver"}
            </Text>
            <Text className="text-xs text-white/75">{user?.phone ?? ""}</Text>
            <View className="mt-2 self-start rounded-full bg-white/15 px-2.5 py-1">
              <View className="flex-row items-center gap-1">
                <ShieldCheck size={12} color={THEME.gold} />
                <Text className="text-[11px] font-bold uppercase text-gold-light">
                  KYC: {user?.kycStatus ?? "pending"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {saveFeedback ? (
          <View className="mt-4 flex-row items-center gap-2 rounded-2xl bg-teal px-4 py-3">
            <Check size={16} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">{saveFeedback}</Text>
          </View>
        ) : null}

        {/* Edit Profile */}
        <View className="mt-5 rounded-2xl border border-border bg-white p-4">
          <Text className="text-sm font-extrabold text-navy">
            {t("personalDetails")}
          </Text>
          <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-ink-secondary">
            {t("displayName")}
          </Text>
          <TextInput
            value={name}
            onChangeText={setNameDraft}
            placeholder="Your name"
            placeholderTextColor="#94A3B8"
            className="mt-1.5 rounded-xl border border-border bg-surface px-3.5 py-3 text-sm font-semibold text-ink"
          />

          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Globe size={16} color={THEME.navy} />
              <Text className="text-sm font-bold text-navy">
                {t("appLanguage")}
              </Text>
            </View>
            <View className="flex-row gap-2">
              {(
                [
                  { code: "en", label: "English" },
                  { code: "hi", label: "हिन्दी" },
                ] as const
              ).map((lang) => (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    setLanguageDraft(lang.code);
                    if (user) {
                      setUserLocal({ ...user, language: lang.code });
                    }
                  }}
                  className={`rounded-xl px-3 py-1.5 ${
                    language === lang.code
                      ? "bg-navy"
                      : "border border-border bg-surface"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      language === lang.code
                        ? "text-white"
                        : "text-ink-secondary"
                    }`}
                  >
                    {lang.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Reminder Settings */}
        <View className="mt-4 rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-extrabold text-navy">
                {t("dailyReminder")}
              </Text>
              <Text className="text-xs text-ink-muted">
                {t("dailyReminderSub")}
              </Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabledDraft}
              trackColor={{ false: "#CBD5E1", true: THEME.teal }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Text className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-secondary">
            {t("reminderTimeLabel")}
          </Text>
          <View className="mt-2 flex-row gap-2">
            {["09:00", "13:00", "20:00", "21:30"].map((slot) => (
              <Pressable
                key={slot}
                onPress={() => setReminderTimeDraft(slot)}
                className={`flex-1 items-center rounded-xl border py-2 ${
                  reminderTime === slot
                    ? "border-teal bg-teal-soft"
                    : "border-border bg-surface"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    reminderTime === slot ? "text-teal" : "text-ink-secondary"
                  }`}
                >
                  {slot}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          onPress={() => updateMutation.mutate()}
          disabled={updateMutation.isPending}
          className="mt-4 min-h-[50px] items-center justify-center rounded-2xl bg-teal py-3.5 active:opacity-90"
        >
          {updateMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text className="text-sm font-bold text-white">
              {t("savePreferences")}
            </Text>
          )}
        </Pressable>

        {/* Push Notifications Registration */}
        <View className="mt-5 rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row flex-1 items-center gap-2.5 pr-2">
              <BellRing size={18} color={THEME.goldDark} />
              <View className="flex-1">
                <Text className="text-sm font-bold text-navy">
                  Device Push Alerts
                </Text>
                <Text className="text-xs text-ink-muted">
                  Register this device for streak & milestone alerts
                </Text>
              </View>
            </View>
            <Pressable
              onPress={handleEnablePush}
              className="rounded-xl bg-navy px-3.5 py-2"
            >
              <Text className="text-xs font-bold text-white">Sync</Text>
            </Pressable>
          </View>
          {pushStatusMsg ? (
            <Text className="mt-2.5 text-xs font-medium text-teal">
              {pushStatusMsg}
            </Text>
          ) : null}
        </View>

        {/* UPI & Push Testing Lab */}
        <Pressable
          onPress={() => router.push("/diagnostics")}
          className="mt-4 flex-row items-center justify-between rounded-2xl border border-navy/20 bg-white p-4 active:opacity-90"
        >
          <View className="flex-row flex-1 items-center gap-2.5 pr-2">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-surface">
              <Terminal size={18} color={THEME.navy} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-navy">
                UPI & Push Testing Lab
              </Text>
              <Text className="text-xs text-ink-muted">
                Test UPI app deep links, local alerts & ExpoPushToken
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={THEME.navy} />
        </Pressable>

        {/* Logout */}
        <Pressable
          onPress={handleLogout}
          className="mt-6 min-h-[50px] flex-row items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white py-3.5 active:opacity-85"
        >
          <LogOut size={17} color={THEME.danger} />
          <Text className="text-sm font-bold text-red-600">{t("signOut")}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
