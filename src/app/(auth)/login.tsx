import React, { useState } from "react";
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
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  ArrowRight,
  Flame,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Smartphone,
} from "lucide-react-native";
import { authApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { THEME, normalizeIndianPhone } from "@/lib/theme";

export default function LoginScreen() {
  const router = useRouter();
  const { loginWithDemo, loginWithFirebase } = useAuth();

  const [phoneDigits, setPhoneDigits] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showFirebaseInput, setShowFirebaseInput] = useState(false);
  const [firebaseToken, setFirebaseToken] = useState("");
  const [firebaseLoading, setFirebaseLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async () => {
    setError(null);
    const clean = phoneDigits.replace(/\D/g, "");
    if (clean.length < 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    const formattedPhone = normalizeIndianPhone(clean);
    setSendingOtp(true);
    try {
      const res = await authApi.sendOtp(formattedPhone);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: "/(auth)/otp",
        params: {
          phone: formattedPhone,
          devOtp: res.devOtp ?? "",
        },
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Could not send OTP right now. Try Demo Login below.";
      setError(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await loginWithDemo();
      router.replace("/(tabs)");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Demo login failed. Server may be waking up—please retry.";
      setError(msg);
    } finally {
      setDemoLoading(false);
    }
  };

  const handleFirebaseSignIn = async () => {
    if (!firebaseToken.trim()) {
      setError("Paste a Firebase ID token to verify.");
      return;
    }
    setError(null);
    setFirebaseLoading(true);
    try {
      await loginWithFirebase(firebaseToken.trim());
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Firebase verification failed."
      );
    } finally {
      setFirebaseLoading(false);
    }
  };

  const busy = sendingOtp || demoLoading || firebaseLoading;

  return (
    <SafeAreaView className="flex-1 bg-navy" edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Navy Brand Hero */}
          <View className="px-6 pb-8 pt-6">
            <View className="flex-row items-center gap-3">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-teal">
                <Text className="text-2xl font-black text-white">₹</Text>
              </View>
              <View>
                <Text className="text-2xl font-extrabold tracking-tight text-white">
                  MicroSave
                </Text>
                <Text className="text-xs font-medium text-teal-soft">
                  Daily Micro-Savings for India
                </Text>
              </View>
            </View>

            <Text className="mt-7 text-3xl font-extrabold leading-9 text-white">
              Start with ₹10.{"\n"}Build wealth daily.
            </Text>
            <Text className="mt-2.5 text-sm leading-5 text-white/80">
              Automate spare change, hit daily streaks, and watch small saves
              turn into real goals.
            </Text>

            <View className="mt-5 flex-row flex-wrap gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
                <Flame size={13} color={THEME.gold} />
                <Text className="text-xs font-semibold text-white">
                  Daily Streaks
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
                <ShieldCheck size={13} color="#7CE0D8" />
                <Text className="text-xs font-semibold text-white">
                  Bank-grade JWT
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5">
                <Sparkles size={13} color={THEME.gold} />
                <Text className="text-xs font-semibold text-white">
                  UPI Round-ups
                </Text>
              </View>
            </View>
          </View>

          {/* Bottom Surface Card */}
          <View className="flex-1 rounded-t-3xl bg-surface px-6 pb-8 pt-7">
            <Text className="text-lg font-extrabold text-navy">
              Sign in or create account
            </Text>
            <Text className="mt-1 text-xs text-ink-muted">
              Enter your 10-digit mobile number to receive a one-time password.
            </Text>

            {error ? (
              <View className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-red-700">{error}</Text>
              </View>
            ) : null}

            <View className="mt-5">
              <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Mobile Number
              </Text>
              <View className="flex-row items-center rounded-2xl border border-border bg-white px-4 py-1">
                <Smartphone size={18} color={THEME.navy} />
                <Text className="ml-2.5 text-base font-bold text-navy">+91</Text>
                <View className="mx-3 h-5 w-[1px] bg-border" />
                <TextInput
                  value={phoneDigits}
                  onChangeText={(t) =>
                    setPhoneDigits(t.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="98765 43210"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!busy}
                  className="flex-1 py-3 text-base font-semibold text-ink"
                />
              </View>
            </View>

            <Pressable
              onPress={handleSendOtp}
              disabled={busy}
              className={`mt-4 min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-teal px-5 py-3.5 active:opacity-90 ${
                busy ? "opacity-70" : ""
              }`}
            >
              {sendingOtp ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text className="text-base font-bold text-white">
                    Send OTP
                  </Text>
                  <ArrowRight size={18} color="#FFFFFF" />
                </>
              )}
            </Pressable>

            {/* Divider */}
            <View className="my-5 flex-row items-center gap-3">
              <View className="h-[1px] flex-1 bg-border" />
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Quick Access
              </Text>
              <View className="h-[1px] flex-1 bg-border" />
            </View>

            {/* Demo Saver Login */}
            <Pressable
              onPress={handleDemoLogin}
              disabled={busy}
              className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border-2 border-navy bg-white px-5 py-3.5 active:opacity-90 ${
                busy ? "opacity-70" : ""
              }`}
            >
              {demoLoading ? (
                <ActivityIndicator color={THEME.navy} />
              ) : (
                <>
                  <Sparkles size={18} color={THEME.goldDark} />
                  <Text className="text-base font-bold text-navy">
                    Try Demo Saver Account
                  </Text>
                </>
              )}
            </Pressable>
            <Text className="mt-2 text-center text-[11px] text-ink-muted">
              Uses live backend /auth/dev-demo-login with preloaded goals &
              streaks
            </Text>

            {/* Optional Firebase ID Token Sign-in */}
            <Pressable
              onPress={() => setShowFirebaseInput((prev) => !prev)}
              className="mt-5 flex-row items-center justify-center gap-1.5 py-2"
            >
              <KeyRound size={14} color={THEME.inkSecondary} />
              <Text className="text-xs font-semibold text-ink-secondary">
                {showFirebaseInput
                  ? "Hide Firebase Token Sign-in"
                  : "Sign in with Firebase ID Token"}
              </Text>
            </Pressable>

            {showFirebaseInput ? (
              <View className="mt-2 rounded-2xl border border-border bg-white p-3.5">
                <TextInput
                  value={firebaseToken}
                  onChangeText={setFirebaseToken}
                  placeholder="Paste Firebase idToken..."
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  className="rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-ink"
                />
                <Pressable
                  onPress={handleFirebaseSignIn}
                  disabled={busy}
                  className="mt-2.5 min-h-[44px] items-center justify-center rounded-xl bg-navy py-2.5"
                >
                  {firebaseLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-xs font-bold text-white">
                      Verify Firebase Token
                    </Text>
                  )}
                </Pressable>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
