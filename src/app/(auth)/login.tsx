import React, { useCallback, useState } from "react";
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
  CheckCircle2,
  Flame,
  Link2,
  Mail,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react-native";
import { ApiError } from "@/lib/api";
import { DEFAULT_API_BASE_URL, getApiBaseUrl } from "@/lib/config";
import { useAuth } from "@/context/AuthContext";
import {
  completeFirebaseEmailLink,
  isFirebaseConfigured,
  sendFirebaseEmailLink,
} from "@/lib/firebase";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { THEME } from "@/lib/theme";

export default function LoginScreen() {
  const router = useRouter();
  const { loginWithDemo, loginWithFirebase } = useAuth();

  const [email, setEmail] = useState("");
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null);
  const [pastedLink, setPastedLink] = useState("");
  const [sendingLink, setSendingLink] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firebaseReady = isFirebaseConfigured();

  const handleFirebaseIdToken = useCallback(
    async (firebaseIdToken: string) => {
      setError(null);
      await loginWithFirebase(firebaseIdToken);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    },
    [loginWithFirebase, router]
  );

  const handleSendEmailLink = async () => {
    setError(null);
    if (!firebaseReady) {
      setError(
        "Firebase config missing. Add EXPO_PUBLIC_FIREBASE_* values in .env and restart Expo."
      );
      return;
    }

    setSendingLink(true);
    try {
      await sendFirebaseEmailLink(email);
      setLinkSentTo(email.trim());
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send sign-in link."
      );
    } finally {
      setSendingLink(false);
    }
  };

  const handleVerifyPastedLink = async () => {
    if (!pastedLink.trim()) {
      setError("Paste the Firebase sign-in link from your email.");
      return;
    }
    setError(null);
    setVerifyingLink(true);
    try {
      const { idToken } = await completeFirebaseEmailLink(
        pastedLink.trim(),
        linkSentTo ?? email.trim()
      );
      await handleFirebaseIdToken(idToken);
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Could not verify email link."
      );
    } finally {
      setVerifyingLink(false);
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

  const busy = sendingLink || verifyingLink || demoLoading;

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
                  Firebase Verified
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
              Sign in with Google or Email Link
            </Text>
            <Text className="mt-1 text-xs text-ink-muted">
              Passwordless verification powered by Firebase Authentication.
            </Text>

            {!firebaseReady ? (
              <View className="mt-3 rounded-xl border border-gold/40 bg-gold-soft px-3.5 py-2.5">
                <Text className="text-[11px] font-medium text-gold-dark">
                  Firebase `.env` config not loaded yet. Copy `.env.example` to
                  `.env`, add `EXPO_PUBLIC_FIREBASE_*` keys, and restart Expo.
                </Text>
              </View>
            ) : null}

            {error ? (
              <View className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5">
                <Text className="text-xs font-medium text-red-700">{error}</Text>
              </View>
            ) : null}

            {/* 1. Google Sign-In */}
            <View className="mt-5">
              <GoogleSignInButton
                disabled={busy}
                onSuccessIdToken={handleFirebaseIdToken}
                onError={(msg) => setError(msg)}
              />
            </View>

            <View className="my-5 flex-row items-center gap-3">
              <View className="h-[1px] flex-1 bg-border" />
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Or Email Link
              </Text>
              <View className="h-[1px] flex-1 bg-border" />
            </View>

            {/* 2. Firebase Passwordless Email Link */}
            <View>
              <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Email Address
              </Text>
              <View className="flex-row items-center rounded-2xl border border-border bg-white px-4 py-1">
                <Mail size={18} color={THEME.navy} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!busy}
                  className="ml-3 flex-1 py-3 text-base font-semibold text-ink"
                />
              </View>
            </View>

            <Pressable
              onPress={() => void handleSendEmailLink()}
              disabled={busy}
              className={`mt-3.5 min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-teal px-5 py-3.5 active:opacity-90 ${
                busy ? "opacity-70" : ""
              }`}
            >
              {sendingLink ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text className="text-base font-bold text-white">
                    {linkSentTo ? "Resend Email Link" : "Send Sign-In Link"}
                  </Text>
                  <ArrowRight size={18} color="#FFFFFF" />
                </>
              )}
            </Pressable>

            {linkSentTo ? (
              <View className="mt-4 rounded-2xl border border-teal/30 bg-white p-4">
                <View className="flex-row items-center gap-2">
                  <CheckCircle2 size={16} color={THEME.teal} />
                  <Text className="flex-1 text-xs font-extrabold text-navy">
                    Link sent to {linkSentTo}
                  </Text>
                </View>
                <Text className="mt-1 text-[11px] text-ink-muted">
                  Tap the link in your email, or paste the sign-in link URL
                  below to verify directly inside the app:
                </Text>
                <View className="mt-2.5 flex-row items-center gap-2">
                  <View className="flex-1 flex-row items-center rounded-xl border border-border bg-surface px-3">
                    <Link2 size={14} color={THEME.muted} />
                    <TextInput
                      value={pastedLink}
                      onChangeText={setPastedLink}
                      placeholder="https://..."
                      autoCapitalize="none"
                      className="ml-2 flex-1 py-2.5 text-xs text-ink"
                    />
                  </View>
                  <Pressable
                    onPress={() => void handleVerifyPastedLink()}
                    disabled={verifyingLink}
                    className="rounded-xl bg-navy px-3.5 py-2.5"
                  >
                    {verifyingLink ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text className="text-xs font-bold text-white">
                        Verify
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Divider */}
            <View className="my-5 flex-row items-center gap-3">
              <View className="h-[1px] flex-1 bg-border" />
              <Text className="text-xs font-semibold uppercase text-ink-muted">
                Quick Access
              </Text>
              <View className="h-[1px] flex-1 bg-border" />
            </View>

            {/* 3. Demo Saver Login */}
            <Pressable
              onPress={() => void handleDemoLogin()}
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

            <Pressable
              onPress={() => router.push("/diagnostics")}
              className="mt-4 flex-row items-center justify-center gap-1.5 py-2"
            >
              <Server size={13} color={THEME.navy} />
              <Text className="text-xs font-semibold text-navy">
                {getApiBaseUrl() === DEFAULT_API_BASE_URL
                  ? "Backend: Render Live · Switch / Test"
                  : `Backend: ${getApiBaseUrl()}`}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
