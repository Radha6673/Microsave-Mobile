import { Linking, Platform } from "react-native";

export type UpiAppId = "any" | "gpay" | "phonepe" | "paytm" | "bhim";

export interface UpiAppOption {
  id: UpiAppId;
  label: string;
  scheme: string;
  prefix: string;
}

export const UPI_APP_OPTIONS: UpiAppOption[] = [
  { id: "any", label: "Any UPI", scheme: "upi", prefix: "upi://pay" },
  { id: "gpay", label: "Google Pay", scheme: "tez", prefix: "tez://upi/pay" },
  { id: "phonepe", label: "PhonePe", scheme: "phonepe", prefix: "phonepe://pay" },
  { id: "paytm", label: "Paytm", scheme: "paytmmp", prefix: "paytmmp://pay" },
  { id: "bhim", label: "BHIM", scheme: "bhim", prefix: "bhim://upi/pay" },
];

export interface BuildUpiUrlParams {
  vpa: string;
  merchantName?: string;
  amount: number;
  note?: string;
  orderId?: string;
  appId?: UpiAppId;
}

export function buildUpiUrl({
  vpa,
  merchantName = "MicroSave",
  amount,
  note = "MicroSave Deposit",
  orderId,
  appId = "any",
}: BuildUpiUrlParams): string {
  const option =
    UPI_APP_OPTIONS.find((item) => item.id === appId) ?? UPI_APP_OPTIONS[0];
  const queryParts = [
    `pa=${encodeURIComponent(vpa)}`,
    `pn=${encodeURIComponent(merchantName)}`,
    `am=${encodeURIComponent(amount.toFixed(2))}`,
    "cu=INR",
    `tn=${encodeURIComponent(note)}`,
  ];
  if (orderId) {
    queryParts.push(`tr=${encodeURIComponent(orderId)}`);
  }
  return `${option.prefix}?${queryParts.join("&")}`;
}

export async function probeUpiApps(): Promise<
  Record<UpiAppId, { available: boolean; scheme: string; label: string }>
> {
  const entries = await Promise.all(
    UPI_APP_OPTIONS.map(async (opt) => {
      if (Platform.OS === "web") {
        return [
          opt.id,
          { available: false, scheme: opt.scheme, label: opt.label },
        ] as const;
      }
      try {
        const supported = await Linking.canOpenURL(`${opt.prefix}?pa=test@upi`);
        return [
          opt.id,
          { available: supported, scheme: opt.scheme, label: opt.label },
        ] as const;
      } catch {
        return [
          opt.id,
          { available: false, scheme: opt.scheme, label: opt.label },
        ] as const;
      }
    })
  );

  return Object.fromEntries(entries) as Record<
    UpiAppId,
    { available: boolean; scheme: string; label: string }
  >;
}

export async function launchUpiIntent(url: string): Promise<{
  launched: boolean;
  reason?: string;
}> {
  if (Platform.OS === "web") {
    return {
      launched: false,
      reason:
        "UPI deep links (upi://pay) require a physical Android or iOS device with a UPI app installed.",
    };
  }

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      return {
        launched: false,
        reason:
          "No compatible UPI app handler detected on this device (or Android <queries> requires a dev/preview APK build).",
      };
    }
    await Linking.openURL(url);
    return { launched: true };
  } catch (err) {
    return {
      launched: false,
      reason:
        err instanceof Error ? err.message : "Failed to launch UPI intent.",
    };
  }
}
