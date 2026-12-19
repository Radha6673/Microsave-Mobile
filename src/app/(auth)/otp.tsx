import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { CheckCircle2, ChevronLeft, RefreshCw } from "lucide-react-native";
import { authApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { THEME } from "@/lib/theme";

export default function OtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; devOtp?: string }>();
  const { verifyOtp } = useAuth();

  const phone = params.phone ?? "";
  const [otp, setOtp] = useState(params.devOtp ?? "");
  const [name, setName] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const handleVerify = async () => {
    setError(null);
    if (otp.trim().length < 4) {
      setError("Enter the verification code sent to your mobile.");
      return;
    }

    setLoading(true);
    try {
      await verifyOtp(phone, otp.trim(), name.trim() || undefined);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Invalid OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || !phone) return;
    setError(null);
    setResending(true);
    try {
      const res = await authApi.sendOtp(phone);
      if (res.devOtp) setOtp(res.devOtp);
      setCountdown(30);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to resend OTP."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1 px-6 pt-4"
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-white"
          >
            <ChevronLeft size={20} color={THEME.navy} />
          </Pressable>

          <Text className="mt-6 text-2xl font-extrabold text-navy">
            Verify Mobile Number
          </Text>
          <Text className="mt-1.5 text-sm text-ink-secondary">
            Enter the OTP sent to{" "}
            <Text className="font-bold text-navy">{phone || "your phone"}</Text>
          </Text>

          {params.devOtp ? (
            <View className="mt-4 rounded-xl border border-gold/40 bg-gold-soft px-3.5 py-2.5">
              <Text className="text-xs font-semibold text-gold-dark">
                Dev OTP pre-filled: {params.devOtp}
              </Text>
            </View>
          ) : null}

          {error ? (
            <View className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5">
              <Text className="text-xs font-medium text-red-700">{error}</Text>
            </View>
          ) : null}

          <View className="mt-6">
            <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              6-Digit OTP
            </Text>
            <TextInput
              value={otp}
              onChangeText={(t) => setOtp(t.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={6}
              className="rounded-2xl border border-border bg-white px-4 py-4 text-center text-2xl font-extrabold tracking-[8px] text-navy"
            />
          </View>

          <View className="mt-4">
            <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Your Name (Optional for new users)
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aarav Sharma"
              placeholderTextColor="#94A3B8"
              className="rounded-2xl border border-border bg-white px-4 py-3.5 text-base text-ink"
            />
          </View>

          <Pressable
            onPress={handleVerify}
            disabled={loading}
            className={`mt-6 min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-teal py-3.5 active:opacity-90 ${
              loading ? "opacity-70" : ""
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <CheckCircle2 size={18} color="#FFFFFF" />
                <Text className="text-base font-bold text-white">
                  Verify & Continue
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={handleResend}
            disabled={countdown > 0 || resending}
            className="mt-4 flex-row items-center justify-center gap-1.5 py-3"
          >
            <RefreshCw
              size={14}
              color={countdown > 0 ? THEME.muted : THEME.navy}
            />
            <Text
              className={`text-sm font-semibold ${
                countdown > 0 ? "text-ink-muted" : "text-navy"
              }`}
            >
              {countdown > 0
                ? `Resend OTP in ${countdown}s`
                : resending
                  ? "Sending..."
                  : "Resend OTP"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
