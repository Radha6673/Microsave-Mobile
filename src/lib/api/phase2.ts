import { apiRequest } from "@/lib/api/client";
import type {
  ApplyReferralResponse,
  HoldingAssetId,
  HoldingsResponse,
  Mandate,
  MandateDebitResponse,
  MandateFrequency,
  PaymentConfigResponse,
  ReferralsResponse,
  RoundupSimulateResponse,
  RoundupState,
  RoundupSweepResponse,
  RoundupsResponse,
  UpiOrder,
  UpiVerifyResponse,
} from "@/types/api";

export const roundupsApi = {
  getOverview() {
    return apiRequest<RoundupsResponse>("/roundups");
  },

  updateSettings(payload: {
    enabled?: boolean;
    roundTo?: 10 | 50 | 100;
    sweepThreshold?: number;
    autoSweep?: boolean;
    defaultGoalId?: string | null;
  }) {
    return apiRequest<{ roundup: RoundupState }>("/roundups/settings", {
      method: "PATCH",
      body: payload,
    });
  },

  simulateSpend(payload: {
    spendAmount: number;
    merchant?: string;
    goalId?: string;
  }) {
    return apiRequest<RoundupSimulateResponse>("/roundups/simulate", {
      method: "POST",
      body: payload,
    });
  },

  sweep(payload: { goalId?: string; idempotencyKey?: string } = {}) {
    return apiRequest<RoundupSweepResponse>("/roundups/sweep", {
      method: "POST",
      body: payload,
    });
  },
};

export const paymentsApi = {
  getConfig() {
    return apiRequest<PaymentConfigResponse>("/payments/config");
  },

  createUpiOrder(amount: number, goalId?: string | null) {
    return apiRequest<{ order: UpiOrder }>("/payments/upi/order", {
      method: "POST",
      body: goalId ? { amount, goalId } : { amount },
    });
  },

  verifyUpiOrder(payload: {
    orderId: string;
    paymentId?: string;
    signature?: string;
  }) {
    return apiRequest<UpiVerifyResponse>("/payments/upi/verify", {
      method: "POST",
      body: payload,
    });
  },
};

export const mandatesApi = {
  list() {
    return apiRequest<{ mandates: Mandate[] }>("/mandates");
  },

  create(payload: {
    upiId: string;
    maxAmount: number;
    frequency: MandateFrequency;
    goalId?: string;
    consentAccepted: boolean;
  }) {
    return apiRequest<{ mandate: Mandate }>("/mandates", {
      method: "POST",
      body: payload,
    });
  },

  authorize(mandateId: string) {
    return apiRequest<{ mandate: Mandate }>(`/mandates/${mandateId}/authorize`, {
      method: "POST",
      body: {},
    });
  },

  update(
    mandateId: string,
    payload: {
      status?: "active" | "paused" | "cancelled";
      maxAmount?: number;
      frequency?: MandateFrequency;
      goalId?: string | null;
      cancelledReason?: string;
    }
  ) {
    return apiRequest<{ mandate: Mandate }>(`/mandates/${mandateId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  debit(mandateId: string, payload: { amount: number; goalId?: string }) {
    return apiRequest<MandateDebitResponse>(`/mandates/${mandateId}/debit`, {
      method: "POST",
      body: payload,
    });
  },
};

export const holdingsApi = {
  list() {
    return apiRequest<HoldingsResponse>("/holdings");
  },

  verifyKyc(payload: { panNumber: string; fullName?: string }) {
    return apiRequest<{ message: string; kycStatus: string }>(
      "/holdings/kyc/verify",
      {
        method: "POST",
        body: payload,
      }
    );
  },

  buy(payload: {
    asset: HoldingAssetId;
    amount: number;
    riskDisclosureAccepted?: boolean;
    idempotencyKey?: string;
  }) {
    return apiRequest<HoldingsResponse & { order?: unknown }>("/holdings/buy", {
      method: "POST",
      body: payload,
    });
  },

  redeem(payload: {
    asset: HoldingAssetId;
    units: number;
    idempotencyKey?: string;
  }) {
    return apiRequest<HoldingsResponse & { order?: unknown }>(
      "/holdings/redeem",
      {
        method: "POST",
        body: payload,
      }
    );
  },
};

export const referralsApi = {
  getOverview() {
    return apiRequest<ReferralsResponse>("/referrals");
  },

  applyCode(code: string) {
    return apiRequest<ApplyReferralResponse>("/referrals/apply", {
      method: "POST",
      body: { code },
    });
  },
};
