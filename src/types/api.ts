export interface ReminderSettings {
  enabled: boolean;
  time: string;
  categories: {
    promotional: boolean;
    reminders: boolean;
    transactional: boolean;
  };
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  language: "en" | "hi" | string;
  kycStatus: "pending" | "verified" | "rejected" | string;
  reminder: ReminderSettings;
  createdAt: string;
  isNew?: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface SendOtpResponse {
  message?: string;
  sent?: boolean;
  expiresIn?: number;
  devOtp?: string;
}

export interface SavingsLevel {
  name: string;
  level: number;
  nextThreshold: number;
}

export interface SavingsStreak {
  currentStreak: number;
  longestStreak: number;
  lastSavedDate: string | null;
  freezeCount: number;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  remainingAmount: number;
  progressPercent: number;
  nudge?: string;
  template: string;
  isDefault: boolean;
  projectedDate: string | null;
  deadline: string | null;
  status: "active" | "completed" | "paused" | "archived" | string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsTransaction {
  id: string;
  goalId: string | null;
  goalTitle: string | null;
  amount: number;
  type: "deposit" | "withdraw" | "roundup" | string;
  status: "completed" | "pending" | "failed" | string;
  partnerOrderId: string | null;
  createdAt: string;
}

export interface DashboardResponse {
  totalSaved: number;
  todaySaved: number;
  level: SavingsLevel;
  streak: SavingsStreak;
  goals: Goal[];
  recentTransactions: SavingsTransaction[];
  unlockedMilestonesCount: number;
}

export interface Milestone {
  id: string;
  code: string;
  title: string;
  description: string;
  badge: string;
  rewardType: string;
  freezeTokens: number;
  achieved: boolean;
  achievedAt: string | null;
}

export interface MilestonesResponse {
  milestones: Milestone[];
  level: SavingsLevel;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SavingsHistoryResponse {
  transactions: SavingsTransaction[];
  pagination: Pagination;
}

export interface AppNotification {
  id: string;
  code: string;
  category: string;
  title: string;
  body: string;
  readAt: string | null;
  sentAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

export interface DepositPayload {
  amount: number;
  goalId?: string | null;
  source?: string;
}

export interface WithdrawPayload {
  amount: number;
  goalId?: string | null;
  reason?: string;
  idempotencyKey?: string;
}

export interface WithdrawResponse {
  transaction: SavingsTransaction;
  goal: Goal | null;
  totalSaved: number;
}

export interface CreateGoalPayload {
  title: string;
  targetAmount: number;
  template?: string;
  deadline?: string;
  isDefault?: boolean;
}

export interface UpdateMePayload {
  name?: string;
  email?: string | null;
  language?: "en" | "hi";
  reminder?: Partial<ReminderSettings>;
}

// Round-Ups (roundupRoutes.js)
export interface RoundupSpendEvent {
  id: string;
  merchant: string;
  spendAmount: number;
  roundupAmount: number;
  swept: boolean;
  createdAt: string;
}

export interface RoundupState {
  enabled: boolean;
  roundTo: 10 | 50 | 100;
  sweepThreshold: number;
  autoSweep: boolean;
  defaultGoalId: string | null;
  pendingAmount: number;
  pendingCount: number;
  lastSweptAt: string | null;
  recentSpends: RoundupSpendEvent[];
}

export interface RoundupSweep {
  id: string;
  amount: number;
  goalId?: string | null;
  createdAt: string;
}

export interface RoundupsResponse {
  roundup: RoundupState;
  sweeps: RoundupSweep[];
}

export interface RoundupSimulateResponse {
  spendAmount: number;
  roundupAmount: number;
  autoSwept: boolean;
  roundup: RoundupState;
  sweep?: RoundupSweep;
  transaction?: SavingsTransaction;
  goal?: Goal | null;
  streak?: SavingsStreak;
  totalSaved?: number;
  level?: SavingsLevel;
  newlyUnlocked?: Milestone[];
}

export interface RoundupSweepResponse {
  sweep: RoundupSweep;
  transaction: SavingsTransaction;
  goal: Goal | null;
  roundup: RoundupState;
  streak: SavingsStreak;
  totalSaved: number;
  level: SavingsLevel;
  newlyUnlocked?: Milestone[];
}

// UPI Payments (paymentRoutes.js)
export interface PaymentConfigResponse {
  provider: "simulated" | "razorpay" | string;
  keyId: string | null;
}

export interface UpiOrder {
  id: string;
  orderId: string;
  provider: string;
  amount: number;
  currency: string;
  purpose: string;
  goalId: string | null;
  upiIntentUrl: string | null;
  qrDataUrl: string | null;
  keyId: string | null;
  status: string;
  createdAt: string;
}

export interface UpiVerifyResponse {
  order: UpiOrder;
  transaction: SavingsTransaction;
  goal: Goal | null;
  streak: SavingsStreak;
  totalSaved: number;
  level: SavingsLevel;
  newlyUnlocked?: Milestone[];
}

// UPI AutoPay Mandates (mandateRoutes.js)
export type MandateFrequency =
  | "daily"
  | "weekly"
  | "monthly"
  | "as_presented";

export interface Mandate {
  id: string;
  mandateId: string;
  provider: string;
  upiId: string;
  maxAmount: number;
  frequency: MandateFrequency;
  goalId: string | null;
  goalTitle: string | null;
  status: "pending" | "active" | "paused" | "cancelled" | string;
  consentedAt: string | null;
  authorizedAt: string | null;
  pausedAt: string | null;
  cancelledAt: string | null;
  lastDebitedAt: string | null;
  totalDebited: number;
  createdAt: string;
}

export interface MandateDebitResponse {
  mandate: Mandate;
  transaction: SavingsTransaction;
  goal: Goal | null;
  streak: SavingsStreak;
  totalSaved: number;
  level: SavingsLevel;
  newlyUnlocked?: Milestone[];
}

// Holdings & KYC (holdingRoutes.js)
export type HoldingAssetId = "gold_mf" | "gold_digital";

export interface HoldingAssetQuote {
  asset: string;
  quoteId: string;
  buyPrice: number;
  sellPrice: number;
  gstRate: number;
  currency: string;
  expiresAt: string;
}

export interface HoldingAssetOption {
  asset: HoldingAssetId | string;
  partner?: string;
  schemeName?: string;
  unitLabel?: string;
  currentPrice?: number;
  minAmount?: number;
  regulated?: boolean;
  regulationLabel?: string;
  gstRate?: number;
  riskDisclosure?: string | null;
  quote?: HoldingAssetQuote;
}

export interface HoldingItem {
  id: string;
  asset: HoldingAssetId | string;
  partner: string;
  schemeName: string;
  unitLabel: string;
  units: number;
  investedAmount: number;
  avgBuyPrice: number;
  currentPrice: number;
  currentValue: number;
  unrealizedPnl: number;
  pnlPercent: number;
  regulated: boolean;
  lastSyncedAt: string | null;
}

export interface HoldingOrder {
  id: string;
  asset: string;
  type: "buy" | "redeem" | string;
  amount: number;
  units: number;
  status: string;
  createdAt: string;
}

export interface HoldingsResponse {
  kycStatus: "pending" | "verified" | "rejected" | string;
  assets: HoldingAssetOption[];
  holdings: HoldingItem[];
  totals: {
    investedAmount: number;
    currentValue: number;
    unrealizedPnl: number;
  };
  orders: HoldingOrder[];
}

// Referrals (referralRoutes.js)
export interface ReferralEntry {
  id?: string;
  name?: string;
  phone?: string;
  status?: string;
  createdAt?: string;
}

export interface ReferralsResponse {
  referralCode: string;
  stats: {
    totalReferred: number;
    rewardedCount: number;
    pendingCount: number;
    freezesEarned: number;
  };
  appliedReferral: {
    code?: string;
    status?: string;
    appliedAt?: string;
  } | null;
  referrals: ReferralEntry[];
}

export interface ApplyReferralResponse extends ReferralsResponse {
  message: string;
  rewardedNow: boolean;
}
