import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Linking from "expo-linking";
import * as Haptics from "expo-haptics";
import { CheckCircle2, Mail } from "lucide-react-native";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  completeFirebaseEmailLink,
  getPendingEmailForLink,
  isFirebaseEmailSignInLink,
} from "@/lib/firebase";
import { THEME } from "@/lib/theme";

export default function AuthCallbackScreen() {
  const router = useRouter();
  const { loginWithFirebase } = useAuth();
  const linkedUrl = Linking.useURL();

  const [resolvedUrl, setResolvedUrl] = useState<string>("");
  const [needsEmail, setNeedsEmail] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const attemptVerify = useCallback(
    async (targetUrl: string, explicitEmail?: string) => {
      setBusy(true);
      setError(null);
      try {
        const { idToken } = await completeFirebaseEmailLink(
          targetUrl,
          explicitEmail
        );
        await loginWithFirebase(idToken);
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
        router.replace("/(tabs)");
      } catch (err) {
        if (err instanceof Error && err.message === "EMAIL_REQUIRED") {
          setNeedsEmail(true);
          setBusy(false);
          return;
        }
        setError(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : "Could not verify email sign-in link."
        );
        setBusy(false);
      }
    },
    [loginWithFirebase, router]
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const initial =
        linkedUrl ||
        (Platform.OS === "web" && typeof window !== "undefined"
          ? window.location.href
          : await Linking.getInitialURL()) ||
        "";

      if (!active) return;
      setResolvedUrl(initial);

      if (!initial || !isFirebaseEmailSignInLink(initial)) {
        setBusy(false);
        setError("No valid Firebase Email Link detected in this URL.");
        return;
      }

      const pendingEmail = await getPendingEmailForLink();
      if (!active) return;
      if (!pendingEmail) {
        setNeedsEmail(true);
        setBusy(false);
        return;
      }

      await attemptVerify(initial, pendingEmail);
    })();

    return () => {
      active = false;
    };
  }, [linkedUrl, attemptVerify]);

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <View className="flex-1 items-center justify-center px-6">
        <View className="w-full rounded-3xl border border-border bg-white p-6">
          <View className="items-center">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-teal-soft">
              {busy ? (
                <ActivityIndicator color={THEME.teal} />
              ) : error ? (
                <Mail size={26} color={THEME.navy} />
              ) : (
                <CheckCircle2 size={28} color={THEME.teal} />
              )}
            </View>
            <Text className="mt-4 text-lg font-extrabold text-navy">
              {busy
                ? "Verifying Email Link..."
                : needsEmail
                  ? "Confirm Your Email"
                  : "Email Link Verification"}
            </Text>
          </View>

          {error ? (
            <View className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5">
              <Text className="text-center text-xs font-medium text-red-700">
                {error}
              </Text>
            </View>
          ) : null}

          {needsEmail ? (
            <View className="mt-4">
              <Text className="text-xs text-ink-secondary">
                Enter the email address you used to request this MicroSave sign-in
                link:
              </Text>
              <TextInput
                value={emailInput}
                onChangeText={setEmailInput}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="you@example.com"
                className="mt-2 rounded-xl border border-border bg-surface px-3.5 py-3 text-sm font-semibold text-ink"
              />
              <Pressable
                onPress={() => void attemptVerify(resolvedUrl, emailInput)}
                className="mt-3 min-h-[48px] items-center justify-center rounded-xl bg-teal py-3"
              >
                <Text className="text-sm font-bold text-white">
                  Complete Sign-In
                </Text>
              </Pressable>
            </View>
          ) : null}

          {!busy ? (
            <Pressable
              onPress={() => router.replace("/(auth)/login")}
              className="mt-4 items-center py-2"
            >
              <Text className="text-xs font-bold text-navy">
                Back to Sign In
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
