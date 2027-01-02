import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  CheckCircle2,
  Smartphone,
  Sparkles,
  Wallet,
  X,
} from "lucide-react-native";
import { goalsApi, paymentsApi, savingsApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  UPI_APP_OPTIONS,
  buildUpiUrl,
  launchUpiIntent,
  type UpiAppId,
} from "@/lib/upi";
import {
  openRazorpayWebCheckout,
  type RazorpayCheckoutInput,
  type RazorpayPaymentSuccess,
} from "@/lib/razorpay";
import { RazorpayCheckoutModal } from "@/components/RazorpayCheckoutModal";
import { useTranslation } from "@/hooks/useTranslation";
import { THEME, formatINR } from "@/lib/theme";

const AMOUNT_PRESETS = [10, 20, 50, 100, 500] as const;

export default function SaveModalScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ mode?: string; goalId?: string }>();

  const [mode, setMode] = useState<"deposit" | "withdraw">(
    params.mode === "withdraw" ? "withdraw" : "deposit"
  );
  const [amountText, setAmountText] = useState("50");
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(
    params.goalId ?? null
  );
  const [paymentRail, setPaymentRail] = useState<"instant" | "upi">("instant");
  const [upiAppId, setUpiAppId] = useState<UpiAppId>("any");
  const [upiNote, setUpiNote] = useState<string | null>(null);
  const [razorpayInput, setRazorpayInput] =
    useState<RazorpayCheckoutInput | null>(null);
  const [verifyingRazorpay, setVerifyingRazorpay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const goalsQuery = useQuery({
    queryKey: ["goals"],
    queryFn: () => goalsApi.list(),
  });

  const paymentConfigQuery = useQuery({
    queryKey: ["payments-config"],
    queryFn: () => paymentsApi.getConfig(),
  });

  const isRazorpay = paymentConfigQuery.data?.provider === "razorpay";

  const invalidateSavingsQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["goals"] }),
      queryClient.invalidateQueries({ queryKey: ["savings-history"] }),
      queryClient.invalidateQueries({ queryKey: ["milestones"] }),
    ]);
  };

  const completeDepositCelebration = async (amount: number) => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSuccessMsg(
      `${formatINR(amount)} saved! Your streak & goals are updated.`
    );
    await invalidateSavingsQueries();
  };

  const actionMutation = useMutation({
    mutationFn: async (): Promise<{
      completed: boolean;
      amount: number;
      isWithdraw?: boolean;
    }> => {
      const amount = Number(amountText);
      if (!Number.isFinite(amount) || amount < 1) {
        throw new Error("Enter a valid amount of at least ₹1.");
      }

      if (mode === "withdraw") {
        await savingsApi.withdraw({
          amount,
          goalId: selectedGoalId,
        });
        return { completed: true, amount, isWithdraw: true };
      }

      if (paymentRail === "upi") {
        const { order } = await paymentsApi.createUpiOrder(
          amount,
          selectedGoalId
        );

        if (order.provider === "razorpay" && order.keyId) {
          const checkoutCfg: RazorpayCheckoutInput = {
            keyId: order.keyId,
            orderId: order.orderId,
            amount: order.amount,
            currency: order.currency,
            description: "MicroSave Savings Deposit",
            prefill: {
              name: user?.name ?? undefined,
              email: user?.email ?? undefined,
              contact: user?.phone ?? undefined,
            },
          };

          if (Platform.OS === "web") {
            const rzpRes = await openRazorpayWebCheckout(checkoutCfg);
            await paymentsApi.verifyUpiOrder({
              orderId: rzpRes.orderId,
              paymentId: rzpRes.paymentId,
              signature: rzpRes.signature,
            });
            return { completed: true, amount };
          }

          setRazorpayInput(checkoutCfg);
          return { completed: false, amount };
        }

        const intentUrl =
          upiAppId === "any" && order.upiIntentUrl
            ? order.upiIntentUrl
            : buildUpiUrl({
                vpa: "microsave@okaxis",
                amount,
                orderId: order.orderId,
                appId: upiAppId,
              });
        const launchRes = await launchUpiIntent(intentUrl);
        if (!launchRes.launched && launchRes.reason) {
          setUpiNote(launchRes.reason);
        }
        await paymentsApi.verifyUpiOrder({ orderId: order.orderId });
        return { completed: true, amount };
      }

      await savingsApi.deposit({
        amount,
        goalId: selectedGoalId,
        source: "quick_save",
      });
      return { completed: true, amount };
    },
    onSuccess: async (res) => {
      if (!res.completed) return;
      if (res.isWithdraw) {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
        setSuccessMsg(
          `Withdrawal request of ${formatINR(res.amount)} submitted.`
        );
        await invalidateSavingsQueries();
        return;
      }
      await completeDepositCelebration(res.amount);
    },
    onError: (err) => {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Transaction failed."
      );
    },
  });

  const handleNativeRazorpaySuccess = async (rzpRes: RazorpayPaymentSuccess) => {
    const amount = razorpayInput?.amount ?? (Number(amountText) || 0);
    setRazorpayInput(null);
    setVerifyingRazorpay(true);
    setError(null);
    try {
      await paymentsApi.verifyUpiOrder({
        orderId: rzpRes.orderId,
        paymentId: rzpRes.paymentId,
        signature: rzpRes.signature,
      });
      await completeDepositCelebration(amount);
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Payment verification failed."
      );
    } finally {
      setVerifyingRazorpay(false);
    }
  };

  const goals = goalsQuery.data?.goals ?? [];
  const busy = actionMutation.isPending || verifyingRazorpay;

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top", "bottom"]}>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
        <Text className="text-xl font-extrabold text-navy">
          {mode === "deposit" ? t("saveMoneyTitle") : t("withdrawMoneyTitle")}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full border border-border bg-white"
        >
          <X size={18} color={THEME.navy} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Mode Switcher */}
        <View className="mt-2 flex-row rounded-2xl border border-border bg-white p-1">
          <Pressable
            onPress={() => {
              setMode("deposit");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 items-center rounded-xl py-2.5 ${
              mode === "deposit" ? "bg-teal" : ""
            }`}
          >
            <Text
              className={`text-sm font-bold ${
                mode === "deposit" ? "text-white" : "text-ink-secondary"
              }`}
            >
              {t("depositTab")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode("withdraw");
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 items-center rounded-xl py-2.5 ${
              mode === "withdraw" ? "bg-navy" : ""
            }`}
          >
            <Text
              className={`text-sm font-bold ${
                mode === "withdraw" ? "text-white" : "text-ink-secondary"
              }`}
            >
              {t("withdrawTab")}
            </Text>
          </Pressable>
        </View>

        {successMsg ? (
          <View className="mt-6 items-center rounded-3xl border border-teal/30 bg-white p-6">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-teal-soft">
              <CheckCircle2 size={30} color={THEME.teal} />
            </View>
            <Text className="mt-4 text-lg font-extrabold text-navy">
              All Done!
            </Text>
            <Text className="mt-1.5 text-center text-sm text-ink-secondary">
              {successMsg}
            </Text>
            <Pressable
              onPress={() => router.back()}
              className="mt-5 w-full items-center rounded-2xl bg-navy py-3.5"
            >
              <Text className="text-sm font-bold text-white">
                Back to Dashboard
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {error ? (
              <View className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
                <Text className="text-xs font-medium text-red-700">{error}</Text>
              </View>
            ) : null}

            {/* Amount Box */}
            <View className="mt-4 items-center rounded-3xl border border-border bg-white px-5 py-6">
              <Text className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Enter Amount
              </Text>
              <View className="mt-2 flex-row items-center justify-center">
                <Text className="text-3xl font-extrabold text-navy">₹</Text>
                <TextInput
                  value={amountText}
                  onChangeText={(val) => setAmountText(val.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  placeholder="50"
                  placeholderTextColor="#94A3B8"
                  className="ml-1 min-w-[90px] text-center text-4xl font-extrabold text-navy"
                />
              </View>

              <View className="mt-5 flex-row flex-wrap justify-center gap-2">
                {AMOUNT_PRESETS.map((amt) => {
                  const selected = Number(amountText) === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => setAmountText(String(amt))}
                      className={`rounded-xl border px-3.5 py-2 ${
                        selected
                          ? "border-teal bg-teal-soft"
                          : "border-border bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          selected ? "text-teal" : "text-ink-secondary"
                        }`}
                      >
                        ₹{amt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Goal Selection */}
            <View className="mt-5">
              <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Allocate To Goal
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Pressable
                  onPress={() => setSelectedGoalId(null)}
                  className={`rounded-xl border px-3.5 py-2.5 ${
                    selectedGoalId === null
                      ? "border-navy bg-navy"
                      : "border-border bg-white"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      selectedGoalId === null
                        ? "text-white"
                        : "text-ink-secondary"
                    }`}
                  >
                    General Vault
                  </Text>
                </Pressable>
                {goals.map((g) => {
                  const selected = selectedGoalId === g.id;
                  return (
                    <Pressable
                      key={g.id}
                      onPress={() => setSelectedGoalId(g.id)}
                      className={`rounded-xl border px-3.5 py-2.5 ${
                        selected
                          ? "border-navy bg-navy"
                          : "border-border bg-white"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          selected ? "text-white" : "text-ink-secondary"
                        }`}
                      >
                        {g.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Payment Rail for Deposit */}
            {mode === "deposit" ? (
              <View className="mt-5">
                <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                  Payment Method
                </Text>
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setPaymentRail("instant")}
                    className={`flex-1 flex-row items-center gap-2 rounded-2xl border p-3.5 ${
                      paymentRail === "instant"
                        ? "border-teal bg-teal-soft"
                        : "border-border bg-white"
                    }`}
                  >
                    <Wallet
                      size={18}
                      color={
                        paymentRail === "instant" ? THEME.teal : THEME.muted
                      }
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-extrabold text-navy">
                        Instant Save
                      </Text>
                      <Text className="text-[11px] text-ink-muted">
                        Direct vault
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => setPaymentRail("upi")}
                    className={`flex-1 flex-row items-center gap-2 rounded-2xl border p-3.5 ${
                      paymentRail === "upi"
                        ? "border-teal bg-teal-soft"
                        : "border-border bg-white"
                    }`}
                  >
                    <Smartphone
                      size={18}
                      color={paymentRail === "upi" ? THEME.teal : THEME.muted}
                    />
                    <View className="flex-1">
                      <Text className="text-xs font-extrabold text-navy">
                        {isRazorpay ? "Razorpay / UPI" : "UPI App"}
                      </Text>
                      <Text className="text-[11px] text-ink-muted">
                        {isRazorpay ? "UPI · Cards · NB" : "GPay / PhonePe"}
                      </Text>
                    </View>
                  </Pressable>
                </View>

                {paymentRail === "upi" && !isRazorpay ? (
                  <View className="mt-3">
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8 }}
                    >
                      {UPI_APP_OPTIONS.map((opt) => {
                        const selected = upiAppId === opt.id;
                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => setUpiAppId(opt.id)}
                            className={`rounded-xl border px-3 py-2 ${
                              selected
                                ? "border-navy bg-navy"
                                : "border-border bg-white"
                            }`}
                          >
                            <Text
                              className={`text-xs font-bold ${
                                selected ? "text-white" : "text-ink-secondary"
                              }`}
                            >
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                    {upiNote ? (
                      <Text className="mt-2 text-[11px] text-ink-muted">
                        {upiNote}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            <Pressable
              onPress={() => {
                setError(null);
                actionMutation.mutate();
              }}
              disabled={busy}
              className={`mt-7 min-h-[54px] flex-row items-center justify-center gap-2 rounded-2xl py-4 active:opacity-90 ${
                mode === "deposit" ? "bg-teal" : "bg-navy"
              }`}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Sparkles size={18} color="#FFFFFF" />
                  <Text className="text-base font-bold text-white">
                    {mode === "deposit"
                      ? paymentRail === "upi" && isRazorpay
                        ? `Pay ${formatINR(Number(amountText) || 0)} via Razorpay`
                        : `Save ${formatINR(Number(amountText) || 0)}`
                      : `Withdraw ${formatINR(Number(amountText) || 0)}`}
                  </Text>
                </>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>

      <RazorpayCheckoutModal
        visible={Boolean(razorpayInput)}
        checkoutInput={razorpayInput}
        onSuccess={(res) => {
          void handleNativeRazorpaySuccess(res);
        }}
        onCancel={(reason) => {
          setRazorpayInput(null);
          if (reason) setError(reason);
        }}
      />
    </SafeAreaView>
  );
}
