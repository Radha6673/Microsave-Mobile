import { Platform } from "react-native";

export interface RazorpayCheckoutInput {
  keyId: string;
  orderId: string;
  amount: number;
  currency?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export interface RazorpayPaymentSuccess {
  paymentId: string;
  orderId: string;
  signature: string;
}

const EXTERNAL_PAYMENT_PREFIXES = [
  "upi://",
  "tez://",
  "phonepe://",
  "paytmmp://",
  "bhim://",
  "gpay://",
  "credpay://",
  "intent://",
];

export function isExternalPaymentScheme(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return EXTERNAL_PAYMENT_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function escapeJsonForInlineScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function buildRazorpayCheckoutHtml(
  input: RazorpayCheckoutInput
): string {
  const options = {
    key: input.keyId,
    amount: Math.round(input.amount * 100),
    currency: input.currency ?? "INR",
    name: "MicroSave",
    description: input.description ?? "MicroSave Savings Deposit",
    order_id: input.orderId,
    prefill: {
      name: input.prefill?.name ?? "",
      email: input.prefill?.email ?? "",
      contact: input.prefill?.contact ?? "",
    },
    theme: {
      color: "#0B3C5D",
    },
  };

  const serialized = escapeJsonForInlineScript(options);

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #EEF4F8;
      color: #0B3C5D;
      display: flex;
      min-height: 100vh;
      align-items: center;
      justify-content: center;
      text-align: center;
      box-sizing: border-box;
    }
    .card {
      background: #FFFFFF;
      border-radius: 16px;
      padding: 24px;
      max-width: 340px;
      width: 100%;
      box-shadow: 0 4px 16px rgba(11, 60, 93, 0.08);
    }
    h2 { margin: 0 0 8px; font-size: 18px; }
    p { margin: 0; font-size: 13px; color: #475569; }
  </style>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body>
  <div class="card">
    <h2>Opening Razorpay Checkout...</h2>
    <p>Please complete your payment securely.</p>
  </div>
  <script>
    (function () {
      function send(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      if (typeof Razorpay === "undefined") {
        send({ type: "failed", message: "Unable to load Razorpay Checkout script." });
        return;
      }

      var config = ${serialized};
      config.handler = function (response) {
        send({
          type: "success",
          paymentId: response.razorpay_payment_id || "",
          orderId: response.razorpay_order_id || config.order_id,
          signature: response.razorpay_signature || ""
        });
      };
      config.modal = {
        ondismiss: function () {
          send({ type: "dismiss" });
        }
      };

      var rzp = new Razorpay(config);
      rzp.on("payment.failed", function (resp) {
        var msg = (resp && resp.error && resp.error.description) || "Payment failed";
        send({ type: "failed", message: msg });
      });
      rzp.open();
    })();
  </script>
</body>
</html>`;
}

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
};

let scriptPromise: Promise<void> | null = null;

function loadRazorpayWebScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser window is not available."));
  }
  const win = window as unknown as { Razorpay?: RazorpayConstructor };
  if (win.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load Razorpay Checkout script."));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function openRazorpayWebCheckout(
  input: RazorpayCheckoutInput
): Promise<RazorpayPaymentSuccess> {
  if (Platform.OS !== "web") {
    throw new Error("openRazorpayWebCheckout is only for web platform.");
  }

  await loadRazorpayWebScript();
  const win = window as unknown as { Razorpay?: RazorpayConstructor };
  const RazorpayCtor = win.Razorpay;
  if (!RazorpayCtor) {
    throw new Error("Razorpay Checkout unavailable in browser.");
  }

  return new Promise<RazorpayPaymentSuccess>((resolve, reject) => {
    let settled = false;
    const rzp = new RazorpayCtor({
      key: input.keyId,
      amount: Math.round(input.amount * 100),
      currency: input.currency ?? "INR",
      name: "MicroSave",
      description: input.description ?? "MicroSave Savings Deposit",
      order_id: input.orderId,
      prefill: input.prefill,
      theme: { color: "#0B3C5D" },
      handler: (response: {
        razorpay_payment_id?: string;
        razorpay_order_id?: string;
        razorpay_signature?: string;
      }) => {
        if (settled) return;
        settled = true;
        resolve({
          paymentId: response.razorpay_payment_id ?? "",
          orderId: response.razorpay_order_id ?? input.orderId,
          signature: response.razorpay_signature ?? "",
        });
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new Error("Payment cancelled."));
        },
      },
    });

    rzp.on("payment.failed", (resp) => {
      if (settled) return;
      settled = true;
      reject(new Error(resp?.error?.description ?? "Razorpay payment failed."));
    });

    rzp.open();
  });
}
