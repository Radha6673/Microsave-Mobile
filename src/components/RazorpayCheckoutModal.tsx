import React, { useMemo } from "react";
import { ActivityIndicator, Linking, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { ShieldCheck, X } from "lucide-react-native";
import {
  buildRazorpayCheckoutHtml,
  isExternalPaymentScheme,
  type RazorpayCheckoutInput,
  type RazorpayPaymentSuccess,
} from "@/lib/razorpay";
import { THEME } from "@/lib/theme";

interface RazorpayCheckoutModalProps {
  visible: boolean;
  checkoutInput: RazorpayCheckoutInput | null;
  onSuccess: (result: RazorpayPaymentSuccess) => void;
  onCancel: (reason?: string) => void;
}

export function RazorpayCheckoutModal({
  visible,
  checkoutInput,
  onSuccess,
  onCancel,
}: RazorpayCheckoutModalProps) {
  const html = useMemo(() => {
    if (!checkoutInput) return "";
    return buildRazorpayCheckoutHtml(checkoutInput);
  }, [checkoutInput]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        paymentId?: string;
        orderId?: string;
        signature?: string;
        message?: string;
      };

      if (data.type === "success" && data.paymentId) {
        onSuccess({
          paymentId: data.paymentId,
          orderId: data.orderId ?? checkoutInput?.orderId ?? "",
          signature: data.signature ?? "",
        });
      } else if (data.type === "failed") {
        onCancel(data.message ?? "Payment failed.");
      } else if (data.type === "dismiss") {
        onCancel("Payment cancelled.");
      }
    } catch {
      onCancel("Invalid response from Razorpay Checkout.");
    }
  };

  return (
    <Modal
      visible={visible && Boolean(checkoutInput)}
      animationType="slide"
      onRequestClose={() => onCancel("Payment cancelled.")}
    >
      <SafeAreaView className="flex-1 bg-navy" edges={["top", "bottom"]}>
        <View className="flex-row items-center justify-between px-4 py-3">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={18} color={THEME.gold} />
            <Text className="text-sm font-extrabold text-white">
              Secure Razorpay Checkout
            </Text>
          </View>
          <Pressable
            onPress={() => onCancel("Payment cancelled.")}
            hitSlop={10}
            className="h-9 w-9 items-center justify-center rounded-full bg-white/15"
          >
            <X size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        <View className="flex-1 bg-surface">
          {checkoutInput ? (
            <WebView
              source={{ html, baseUrl: "https://checkout.razorpay.com" }}
              originWhitelist={["*"]}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              renderLoading={() => (
                <View className="absolute inset-0 items-center justify-center bg-surface">
                  <ActivityIndicator size="large" color={THEME.navy} />
                  <Text className="mt-3 text-xs font-semibold text-navy">
                    Loading Razorpay...
                  </Text>
                </View>
              )}
              onMessage={handleMessage}
              onShouldStartLoadWithRequest={(request) => {
                if (isExternalPaymentScheme(request.url)) {
                  Linking.openURL(request.url).catch(() => {});
                  return false;
                }
                return true;
              }}
            />
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
