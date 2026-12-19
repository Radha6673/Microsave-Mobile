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
  status: "active" | "completed" | "paused" | string;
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

// Phase 2 / Extended Endpoint Types
export interface RoundupConfig {
  enabled: boolean;
  stepAmount: 10 | 20 | 50 | 100;
  dailyCap: number;
  goalId: string | null;
  todayRoundedUp: number;
  totalRoundedUp: number;
}

export interface RoundupEvent {
  id: string;
  merchant: string;
  spentAmount: number;
  roundupAmount: number;
  status: "swept" | "pending";
  createdAt: string;
}

export interface UpiOrderResponse {
  orderId: string;
  amount: number;
  upiIntentUrl?: string;
  status: "created" | "pending" | "completed" | "failed";
}

export interface Mandate {
  id: string;
  upiId: string;
  amount: number;
  frequency: "daily" | "weekly" | "monthly";
  status: "active" | "paused" | "revoked" | "pending";
  nextDebitAt: string | null;
  goalTitle?: string | null;
}

export interface Holding {
  id: string;
  assetType: "digital_gold" | "micro_fd" | "liquid_vault" | string;
  title: string;
  investedAmount: number;
  currentValue: number;
  unitsLabel?: string;
  apyLabel?: string;
  returnPercent: number;
}

export interface ReferralSummary {
  code: string;
  totalInvited: number;
  successfulReferrals: number;
  earnedBonus: number;
  pendingBonus: number;
  shareUrl: string;
}
