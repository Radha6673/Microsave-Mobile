import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
} from "expo-notifications";
import {
  Activity,
  BellRing,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Send,
  Server,
  Smartphone,
  Terminal,
  XCircle,
} from "lucide-react-native";
import { apiRequest, paymentsApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  setApiBaseUrl,
} from "@/lib/config";
import { tokenStorage } from "@/lib/storage";
import {
  openRazorpayWebCheckout,
  type RazorpayCheckoutInput,
  type RazorpayPaymentSuccess,
} from "@/lib/razorpay";
import { RazorpayCheckoutModal } from "@/components/RazorpayCheckoutModal";
import {
  getPushDiagnosticSnapshot,
  registerForPushNotificationsAsync,
  sendLocalTestNotification,
  sendRemoteExpoPushTest,
  type PushRegistrationResult,
} from "@/lib/notifications";
import {
  UPI_APP_OPTIONS,
  buildUpiUrl,
  launchUpiIntent,
  probeUpiApps,
  type UpiAppId,
} from "@/lib/upi";
import { ScreenHeader } from "@/components/ScreenHeader";
import { THEME } from "@/lib/theme";

const PROBE_ENDPOINTS = [
  { label: "Health", path: "/health", auth: false },
  { label: "Dashboard", path: "/dashboard", auth: true },
  { label: "Round-Ups", path: "/roundups", auth: true },
  { label: "Payments Config", path: "/payments/config", auth: true },
  { label: "Mandates", path: "/mandates", auth: true },
  { label: "Holdings", path: "/holdings", auth: true },
  { label: "Referrals", path: "/referrals", auth: true },
  { label: "Profile (/me)", path: "/me", auth: true },
  { label: "Notifications", path: "/notifications", auth: true },
] as const;

interface EndpointProbeResult {
  label: string;
  path: string;
  ok: boolean;
  detail: string;
  ms: number;
}

export default function DiagnosticsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Backend Switcher & Health Probe State
  const [apiInput, setApiInput] = useState(getApiBaseUrl());
  const [activeUrl, setActiveUrl] = useState(getApiBaseUrl());
  const [envStatus, setEnvStatus] = useState<string | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeResults, setProbeResults] = useState<EndpointProbeResult[]>([]);

  // UPI & Razorpay Test State
  const [vpa, setVpa] = useState("microsave@okaxis");
  const [testAmount, setTestAmount] = useState("1");
  const [upiStatus, setUpiStatus] = useState<string | null>(null);
  const [lastUpiUrl, setLastUpiUrl] = useState<string | null>(null);
  const [upiBusy, setUpiBusy] = useState(false);
  const [razorpayInput, setRazorpayInput] =
    useState<RazorpayCheckoutInput | null>(null);

  // Push Test State
  const [pushResult, setPushResult] = useState<PushRegistrationResult | null>(
    null
  );
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);
  const [lastReceived, setLastReceived] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  const envQuery = useQuery({
    queryKey: ["diagnostics-env"],
    queryFn: async () => {
      const [apps, snap] = await Promise.all([
        probeUpiApps(),
        getPushDiagnosticSnapshot(),
      ]);
      return { apps, snap };
    },
  });

  const upiApps = envQuery.data?.apps ?? null;
  const snapshot = envQuery.data?.snap ?? null;

  useEffect(() => {
    const recvSub = addNotificationReceivedListener((notification) => {
      const title = notification.request.content.title ?? "Notification";
      const body = notification.request.content.body ?? "";
      setLastReceived(`Received: ${title} — ${body}`);
    });

    const tapSub = addNotificationResponseReceivedListener((response) => {
      const title =
        response.notification.request.content.title ?? "Notification";
      setLastReceived(`Tapped: ${title}`);
    });

    return () => {
      recvSub.remove();
      tapSub.remove();
    };
  }, []);

  const applyBackendUrl = async (nextUrl: string) => {
    const updated = setApiBaseUrl(nextUrl);
    setApiInput(updated);
    setActiveUrl(updated);
    await tokenStorage.saveApiBaseUrl(
      updated === DEFAULT_API_BASE_URL ? null : updated
    );
    queryClient.clear();
    setProbeResults([]);
    setEnvStatus(`Switched active API base URL to: ${updated}`);
    await Haptics.selectionAsync().catch(() => {});
  };

  const handleProbeAll = async () => {
    setProbing(true);
    setEnvStatus(null);
    const results: EndpointProbeResult[] = [];
    for (const item of PROBE_ENDPOINTS) {
      const started = Date.now();
      try {
        await apiRequest(item.path, { auth: item.auth, timeoutMs: 20000 });
        results.push({
          label: item.label,
          path: item.path,
          ok: true,
          detail: "200 OK",
          ms: Date.now() - started,
        });
      } catch (err) {
        results.push({
          label: item.label,
          path: item.path,
          ok: false,
          detail: err instanceof Error ? err.message : "Error",
          ms: Date.now() - started,
        });
      }
    }
    setProbeResults(results);
    setProbing(false);
  };

  const handleTestUpiApp = async (appId: UpiAppId) => {
    setUpiBusy(true);
    setUpiStatus(null);
    try {
      const amt = Math.max(1, Number(testAmount) || 1);
      const { order } = await paymentsApi.createUpiOrder(amt);
      const url =
        appId === "any" && order.upiIntentUrl
          ? order.upiIntentUrl
          : buildUpiUrl({
              vpa: vpa.trim() || "microsave@okaxis",
              amount: amt,
              orderId: order.orderId,
              note: "MicroSave UPI Test",
              appId,
            });
      setLastUpiUrl(url);
      const res = await launchUpiIntent(url);
      if (res.launched) {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
        setUpiStatus(
          `Launched UPI app (${order.provider} order: ${order.orderId}).`
        );
      } else {
        setUpiStatus(res.reason ?? "Could not launch UPI intent.");
      }
    } catch (err) {
      setUpiStatus(
        err instanceof Error ? err.message : "UPI test failed unexpectedly."
      );
    } finally {
      setUpiBusy(false);
    }
  };

  const handleTestRazorpay = async () => {
    setUpiBusy(true);
    setUpiStatus(null);
    setLastUpiUrl(null);
    try {
      const amt = Math.max(1, Number(testAmount) || 1);
      const { order } = await paymentsApi.createUpiOrder(amt);
      if (order.provider !== "razorpay" || !order.keyId) {
        setUpiStatus(
          `Backend provider is '${order.provider}' (not razorpay).`
        );
        return;
      }

      const cfg: RazorpayCheckoutInput = {
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        description: "MicroSave Razorpay Diagnostic Test",
        prefill: {
          name: user?.name ?? undefined,
          email: user?.email ?? undefined,
          contact: user?.phone ?? undefined,
        },
      };

      if (Platform.OS === "web") {
        const res = await openRazorpayWebCheckout(cfg);
        const verified = await paymentsApi.verifyUpiOrder({
          orderId: res.orderId,
          paymentId: res.paymentId,
          signature: res.signature,
        });
        setUpiStatus(
          `Razorpay verified! Total saved: ₹${verified.totalSaved} (paymentId: ${res.paymentId}).`
        );
        await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        return;
      }

      setRazorpayInput(cfg);
    } catch (err) {
      setUpiStatus(
        err instanceof Error ? err.message : "Razorpay checkout test failed."
      );
    } finally {
      setUpiBusy(false);
    }
  };

  const handleNativeRazorpaySuccess = async (res: RazorpayPaymentSuccess) => {
    setRazorpayInput(null);
    setUpiBusy(true);
    try {
      const verified = await paymentsApi.verifyUpiOrder({
        orderId: res.orderId,
        paymentId: res.paymentId,
        signature: res.signature,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setUpiStatus(
        `Razorpay verified! Total saved: ₹${verified.totalSaved} (paymentId: ${res.paymentId}).`
      );
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      setUpiStatus(
        err instanceof Error ? err.message : "Razorpay verification failed."
      );
    } finally {
      setUpiBusy(false);
    }
  };

  const handleRegisterPush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await registerForPushNotificationsAsync();
      setPushResult(res);
      setPushFeedback(res.message);
      await envQuery.refetch();
    } finally {
      setPushBusy(false);
    }
  };

  const handleLocalPush = async () => {
    setPushBusy(true);
    try {
      const res = await sendLocalTestNotification();
      setPushFeedback(res.message);
      if (res.ok) {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleRemotePush = async () => {
    if (!pushResult?.token) return;
    setPushBusy(true);
    try {
      const res = await sendRemoteExpoPushTest(pushResult.token);
      setPushFeedback(res.message);
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <ScreenHeader
        title="Backend, UPI & Push Lab"
        subtitle="Environment switcher & diagnostics"
        showBack
        rightSlot={
          <Pressable
            onPress={() => {
              void envQuery.refetch();
            }}
            className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-white"
          >
            <RefreshCw size={17} color={THEME.navy} />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 36 }}
      >
        {/* Environment Banner */}
        <View className="rounded-2xl bg-navy p-4">
          <View className="flex-row items-center gap-2">
            <Terminal size={16} color={THEME.gold} />
            <Text className="text-xs font-extrabold uppercase tracking-wider text-gold-light">
              Runtime Environment
            </Text>
          </View>
          <Text className="mt-2 text-xs text-white/90">
            Active API: <Text className="font-bold">{activeUrl}</Text>
          </Text>
          <Text className="mt-1 text-xs text-white/80">
            Platform: <Text className="font-bold">{Platform.OS}</Text> · Physical
            Device:{" "}
            <Text className="font-bold">
              {snapshot?.isDevice ? "Yes" : "No / Web"}
            </Text>
          </Text>
          <Text className="mt-1 text-xs text-white/80">
            Notification Permission:{" "}
            <Text className="font-bold">
              {snapshot?.permissionStatus ?? "checking..."}
            </Text>
          </Text>
          <Text className="mt-1 text-xs text-white/80">
            EAS Project ID:{" "}
            <Text className="font-bold">
              {snapshot?.projectId ?? "Not linked (run eas init)"}
            </Text>
          </Text>
        </View>

        {/* Section 0: Backend Environment Switcher & Probe */}
        <View className="mt-4 rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center gap-2">
            <Server size={18} color={THEME.navy} />
            <Text className="text-base font-extrabold text-navy">
              1. Backend Switcher (Render / Local)
            </Text>
          </View>
          <Text className="mt-1 text-xs text-ink-muted">
            Switch between Render live server and a local Express server (use
            your PC&apos;s LAN IP like http://192.168.1.10:4000/api on a phone).
          </Text>

          <View className="mt-3 flex-row gap-2">
            <Pressable
              onPress={() => void applyBackendUrl(DEFAULT_API_BASE_URL)}
              className={`flex-1 items-center rounded-xl border py-2 ${
                activeUrl === DEFAULT_API_BASE_URL
                  ? "border-navy bg-navy"
                  : "border-border bg-surface"
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  activeUrl === DEFAULT_API_BASE_URL
                    ? "text-white"
                    : "text-ink-secondary"
                }`}
              >
                Render Live
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                setApiInput(
                  Platform.OS === "web"
                    ? "http://localhost:4000/api"
                    : "http://192.168.1.5:4000/api"
                )
              }
              className="flex-1 items-center rounded-xl border border-border bg-surface py-2"
            >
              <Text className="text-xs font-bold text-ink-secondary">
                Prefill Local URL
              </Text>
            </Pressable>
          </View>

          <View className="mt-3 flex-row gap-2">
            <TextInput
              value={apiInput}
              onChangeText={setApiInput}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://.../api"
              className="flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
            />
            <Pressable
              onPress={() => void applyBackendUrl(apiInput)}
              className="items-center justify-center rounded-xl bg-teal px-4 py-2.5"
            >
              <Text className="text-xs font-bold text-white">Apply</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => void handleProbeAll()}
            disabled={probing}
            className="mt-3 min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border border-navy bg-surface py-2.5"
          >
            {probing ? (
              <ActivityIndicator color={THEME.navy} size="small" />
            ) : (
              <>
                <Activity size={15} color={THEME.navy} />
                <Text className="text-xs font-extrabold text-navy">
                  Test All Backend Endpoints
                </Text>
              </>
            )}
          </Pressable>

          {envStatus ? (
            <Text className="mt-2 text-xs font-semibold text-teal">
              {envStatus}
            </Text>
          ) : null}

          {probeResults.length > 0 ? (
            <View className="mt-3 gap-1.5 rounded-xl bg-surface p-3">
              {probeResults.map((r) => (
                <View
                  key={r.path}
                  className="flex-row items-center justify-between gap-2"
                >
                  <View className="flex-row flex-1 items-center gap-1.5">
                    {r.ok ? (
                      <CheckCircle2 size={13} color={THEME.teal} />
                    ) : (
                      <XCircle size={13} color={THEME.danger} />
                    )}
                    <Text className="text-xs font-bold text-navy">
                      {r.label}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className={`max-w-[170px] text-[11px] font-semibold ${
                      r.ok ? "text-teal" : "text-red-600"
                    }`}
                  >
                    {r.ok ? `${r.detail} (${r.ms}ms)` : r.detail}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Section 2: UPI Deep-Link Tester */}
        <View className="mt-4 rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center gap-2">
            <Smartphone size={18} color={THEME.teal} />
            <Text className="text-base font-extrabold text-navy">
              2. UPI Intent Deep-Link Tester
            </Text>
          </View>
          <Text className="mt-1 text-xs text-ink-muted">
            Detects installed UPI handlers (`upi://`, `tez://`, `phonepe://`,
            `paytmmp://`, `bhim://`) and fires a test intent.
          </Text>

          {/* Detected Handlers */}
          <View className="mt-3 flex-row flex-wrap gap-2">
            {UPI_APP_OPTIONS.map((opt) => {
              const entry = upiApps?.[opt.id];
              const ok = Boolean(entry?.available);
              return (
                <View
                  key={opt.id}
                  className={`flex-row items-center gap-1 rounded-full border px-2.5 py-1 ${
                    ok
                      ? "border-teal/30 bg-teal-soft"
                      : "border-border bg-surface"
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 size={12} color={THEME.teal} />
                  ) : (
                    <XCircle size={12} color={THEME.muted} />
                  )}
                  <Text
                    className={`text-[11px] font-bold ${
                      ok ? "text-teal" : "text-ink-muted"
                    }`}
                  >
                    {opt.label}
                  </Text>
                </View>
              );
            })}
          </View>

          <View className="mt-4 flex-row gap-2">
            <View className="flex-[2]">
              <Text className="text-[11px] font-bold uppercase text-ink-secondary">
                Merchant VPA
              </Text>
              <TextInput
                value={vpa}
                onChangeText={setVpa}
                autoCapitalize="none"
                className="mt-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-semibold text-ink"
              />
            </View>
            <View className="flex-1">
              <Text className="text-[11px] font-bold uppercase text-ink-secondary">
                Amount (₹)
              </Text>
              <TextInput
                value={testAmount}
                onChangeText={(t) => setTestAmount(t.replace(/\D/g, ""))}
                keyboardType="number-pad"
                className="mt-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-center text-xs font-bold text-navy"
              />
            </View>
          </View>

          <View className="mt-3 flex-row flex-wrap gap-2">
            <Pressable
              disabled={upiBusy}
              onPress={() => void handleTestRazorpay()}
              className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2.5 active:opacity-85"
            >
              <ExternalLink size={13} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">
                Test Razorpay Checkout
              </Text>
            </Pressable>
            {UPI_APP_OPTIONS.slice(0, 4).map((opt) => (
              <Pressable
                key={opt.id}
                disabled={upiBusy}
                onPress={() => void handleTestUpiApp(opt.id)}
                className="min-h-[42px] flex-row items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2.5 active:opacity-85"
              >
                <ExternalLink size={13} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">
                  Test {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {upiBusy ? (
            <ActivityIndicator color={THEME.teal} style={{ marginTop: 10 }} />
          ) : null}

          {upiStatus ? (
            <View className="mt-3 rounded-xl bg-surface p-3">
              <Text className="text-xs font-semibold text-navy">
                {upiStatus}
              </Text>
              {lastUpiUrl ? (
                <Text className="mt-1 text-[11px] text-ink-muted">
                  URI: {lastUpiUrl}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Section 3: Push Notification Tester */}
        <View className="mt-4 rounded-2xl border border-border bg-white p-4">
          <View className="flex-row items-center gap-2">
            <BellRing size={18} color={THEME.goldDark} />
            <Text className="text-base font-extrabold text-navy">
              3. Push Notifications Tester
            </Text>
          </View>
          <Text className="mt-1 text-xs text-ink-muted">
            Test local banners immediately or request an ExpoPushToken and send a
            remote test via Expo Push Service.
          </Text>

          <View className="mt-4 gap-2.5">
            <Pressable
              disabled={pushBusy}
              onPress={() => void handleRegisterPush()}
              className="min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl bg-navy py-3 active:opacity-90"
            >
              <BellRing size={16} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">
                Request Permission & Fetch Push Token
              </Text>
            </Pressable>

            <Pressable
              disabled={pushBusy}
              onPress={() => void handleLocalPush()}
              className="min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl border border-teal bg-teal-soft py-3 active:opacity-90"
            >
              <Send size={15} color={THEME.teal} />
              <Text className="text-xs font-extrabold text-teal">
                Trigger Local Test Notification (2s)
              </Text>
            </Pressable>

            {pushResult?.token ? (
              <Pressable
                disabled={pushBusy}
                onPress={() => void handleRemotePush()}
                className="min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl bg-gold py-3 active:opacity-90"
              >
                <Send size={15} color={THEME.navyDark} />
                <Text className="text-xs font-extrabold text-navy-dark">
                  Send Remote Expo Push Test
                </Text>
              </Pressable>
            ) : null}
          </View>

          {pushFeedback ? (
            <View className="mt-3 rounded-xl bg-surface p-3">
              <Text className="text-xs font-semibold text-navy">
                {pushFeedback}
              </Text>
              {pushResult?.token ? (
                <Text selectable className="mt-1 text-[11px] text-teal">
                  ExpoPushToken: {pushResult.token}
                </Text>
              ) : null}
              {pushResult?.deviceToken ? (
                <Text selectable className="mt-1 text-[11px] text-ink-muted">
                  Native Token: {pushResult.deviceToken}
                </Text>
              ) : null}
            </View>
          ) : null}

          {lastReceived ? (
            <View className="mt-3 rounded-xl border border-teal/30 bg-teal-soft p-3">
              <Text className="text-xs font-bold text-teal">{lastReceived}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <RazorpayCheckoutModal
        visible={Boolean(razorpayInput)}
        checkoutInput={razorpayInput}
        onSuccess={(res) => {
          void handleNativeRazorpaySuccess(res);
        }}
        onCancel={(reason) => {
          setRazorpayInput(null);
          if (reason) setUpiStatus(reason);
        }}
      />
    </SafeAreaView>
  );
}
