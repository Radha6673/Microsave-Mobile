export const THEME = {
  navy: "#0B3C5D",
  navyLight: "#134F78",
  navyDark: "#072A42",
  teal: "#1B7F79",
  tealLight: "#239C95",
  tealSoft: "#E4F4F3",
  gold: "#E3A008",
  goldLight: "#F5B82E",
  goldSoft: "#FDF5E0",
  goldDark: "#B47B00",
  surface: "#EEF4F8",
  card: "#FFFFFF",
  ink: "#0F172A",
  inkSecondary: "#475569",
  muted: "#64748B",
  border: "#D8E4EE",
  success: "#16A34A",
  danger: "#DC2626",
} as const;

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    }).format(safe);
  } catch {
    const rounded = showDecimals ? safe.toFixed(2) : Math.round(safe).toString();
    return `₹${rounded}`;
  }
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (input.trim().startsWith("+")) return input.trim();
  return `+91${digits}`;
}
