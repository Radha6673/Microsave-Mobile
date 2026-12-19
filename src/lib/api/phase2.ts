import { apiRequest, isRouteUnavailableError } from "@/lib/api/client";
import type {
  Holding,
  Mandate,
  ReferralSummary,
  RoundupConfig,
  RoundupEvent,
  UpiOrderResponse,
} from "@/types/api";

export interface EndpointResult<T> {
  data: T;
  live: boolean;
}

const FALLBACK_ROUNDUP_CONFIG: RoundupConfig = {
  enabled: true,
  stepAmount: 10,
  dailyCap: 100,
  goalId: null,
  todayRoundedUp: 18,
  totalRoundedUp: 240,
};

const FALLBACK_ROUNDUP_EVENTS: RoundupEvent[] = [
  {
    id: "ru-preview-1",
    merchant: "Chai Point UPI",
    spentAmount: 42,
    roundupAmount: 8,
    status: "swept",
    createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
  },
  {
    id: "ru-preview-2",
    merchant: "Metro Smart Recharge",
    spentAmount: 190,
    roundupAmount: 10,
    status: "swept",
    createdAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
  },
];

const FALLBACK_MANDATES: Mandate[] = [
  {
    id: "m-preview-1",
    upiId: "saver@okicici",
    amount: 20,
    frequency: "daily",
    status: "active",
    nextDebitAt: new Date(Date.now() + 86400 * 1000).toISOString(),
    goalTitle: "Emergency Fund",
  },
];

const FALLBACK_HOLDINGS: Holding[] = [
  {
    id: "h-preview-1",
    assetType: "liquid_vault",
    title: "MicroSave Liquid Vault",
    investedAmount: 500,
    currentValue: 518,
    apyLabel: "6.8% p.a.",
    returnPercent: 3.6,
  },
  {
    id: "h-preview-2",
    assetType: "digital_gold",
    title: "24K Digital Gold",
    investedAmount: 310,
    currentValue: 334,
    unitsLabel: "0.0412 g",
    returnPercent: 7.7,
  },
];

const FALLBACK_REFERRAL: ReferralSummary = {
  code: "SAVE50",
  totalInvited: 3,
  successfulReferrals: 2,
  earnedBonus: 100,
  pendingBonus: 50,
  shareUrl: "https://microsave.app/invite/SAVE50",
};

export const roundupsApi = {
  async getOverview(): Promise<
    EndpointResult<{ config: RoundupConfig; events: RoundupEvent[] }>
  > {
    try {
      const [config, eventsRes] = await Promise.all([
        apiRequest<RoundupConfig>("/roundups/config"),
        apiRequest<{ events: RoundupEvent[] }>("/roundups/events"),
      ]);
      return {
        data: { config, events: eventsRes.events ?? [] },
        live: true,
      };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: {
            config: FALLBACK_ROUNDUP_CONFIG,
            events: FALLBACK_ROUNDUP_EVENTS,
          },
          live: false,
        };
      }
      throw err;
    }
  },

  async updateConfig(
    payload: Partial<RoundupConfig>
  ): Promise<EndpointResult<RoundupConfig>> {
    try {
      const config = await apiRequest<RoundupConfig>("/roundups/config", {
        method: "PATCH",
        body: payload,
      });
      return { data: config, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: { ...FALLBACK_ROUNDUP_CONFIG, ...payload },
          live: false,
        };
      }
      throw err;
    }
  },

  async simulatePurchase(
    spentAmount: number,
    merchant: string
  ): Promise<EndpointResult<RoundupEvent>> {
    try {
      const event = await apiRequest<RoundupEvent>("/roundups/simulate", {
        method: "POST",
        body: { spentAmount, merchant },
      });
      return { data: event, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        const step = 10;
        const remainder = spentAmount % step;
        const roundupAmount = remainder === 0 ? step : step - remainder;
        return {
          data: {
            id: `ru-local-${Date.now()}`,
            merchant,
            spentAmount,
            roundupAmount,
            status: "swept",
            createdAt: new Date().toISOString(),
          },
          live: false,
        };
      }
      throw err;
    }
  },
};

export const paymentsApi = {
  async initiateUpi(
    amount: number,
    goalId?: string | null
  ): Promise<EndpointResult<UpiOrderResponse>> {
    try {
      const data = await apiRequest<UpiOrderResponse>("/payments/upi/initiate", {
        method: "POST",
        body: { amount, goalId },
      });
      return { data, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: {
            orderId: `UPI-${Date.now()}`,
            amount,
            upiIntentUrl: `upi://pay?pa=microsave@okaxis&pn=MicroSave&am=${amount}&cu=INR`,
            status: "created",
          },
          live: false,
        };
      }
      throw err;
    }
  },

  async verifyUpi(orderId: string): Promise<EndpointResult<UpiOrderResponse>> {
    try {
      const data = await apiRequest<UpiOrderResponse>("/payments/upi/verify", {
        method: "POST",
        body: { orderId },
      });
      return { data, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: { orderId, amount: 0, status: "completed" },
          live: false,
        };
      }
      throw err;
    }
  },
};

export const mandatesApi = {
  async list(): Promise<EndpointResult<Mandate[]>> {
    try {
      const res = await apiRequest<{ mandates: Mandate[] }>("/mandates/list");
      return { data: res.mandates ?? [], live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return { data: FALLBACK_MANDATES, live: false };
      }
      throw err;
    }
  },

  async create(payload: {
    upiId: string;
    amount: number;
    frequency: "daily" | "weekly" | "monthly";
    goalId?: string | null;
  }): Promise<EndpointResult<Mandate>> {
    try {
      const res = await apiRequest<{ mandate: Mandate }>("/mandates/create", {
        method: "POST",
        body: payload,
      });
      return { data: res.mandate, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: {
            id: `m-local-${Date.now()}`,
            upiId: payload.upiId,
            amount: payload.amount,
            frequency: payload.frequency,
            status: "active",
            nextDebitAt: new Date(Date.now() + 86400 * 1000).toISOString(),
          },
          live: false,
        };
      }
      throw err;
    }
  },

  async toggleStatus(
    mandateId: string,
    status: "active" | "paused" | "revoked"
  ): Promise<EndpointResult<{ status: string }>> {
    try {
      const res = await apiRequest<{ status: string }>(
        `/mandates/${mandateId}/status`,
        {
          method: "PATCH",
          body: { status },
        }
      );
      return { data: res, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return { data: { status }, live: false };
      }
      throw err;
    }
  },
};

export const holdingsApi = {
  async list(): Promise<EndpointResult<Holding[]>> {
    try {
      const res = await apiRequest<{ holdings: Holding[] }>("/holdings/portfolio");
      return { data: res.holdings ?? [], live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return { data: FALLBACK_HOLDINGS, live: false };
      }
      throw err;
    }
  },
};

export const referralsApi = {
  async getSummary(): Promise<EndpointResult<ReferralSummary>> {
    try {
      const res = await apiRequest<ReferralSummary>("/referrals/summary");
      return { data: res, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return { data: FALLBACK_REFERRAL, live: false };
      }
      throw err;
    }
  },

  async applyCode(code: string): Promise<EndpointResult<{ applied: boolean; message: string }>> {
    try {
      const res = await apiRequest<{ applied: boolean; message: string }>(
        "/referrals/apply",
        {
          method: "POST",
          body: { code },
        }
      );
      return { data: res, live: true };
    } catch (err) {
      if (isRouteUnavailableError(err)) {
        return {
          data: {
            applied: true,
            message: `Referral code ${code.toUpperCase()} queued for reward verification.`,
          },
          live: false,
        };
      }
      throw err;
    }
  },
};
