import { apiRequest } from "@/lib/api/client";
import type {
  DepositPayload,
  SavingsHistoryResponse,
  SavingsTransaction,
  WithdrawPayload,
} from "@/types/api";

export const savingsApi = {
  deposit(payload: DepositPayload) {
    return apiRequest<{
      transaction?: SavingsTransaction;
      totalSaved?: number;
      streak?: { currentStreak: number };
    }>("/savings/deposit", {
      method: "POST",
      body: payload,
    });
  },

  withdraw(payload: WithdrawPayload) {
    return apiRequest<{
      transaction?: SavingsTransaction;
      totalSaved?: number;
      message?: string;
    }>("/savings/withdraw", {
      method: "POST",
      body: payload,
    });
  },

  getHistory(page = 1, limit = 20) {
    return apiRequest<SavingsHistoryResponse>(
      `/savings/history?page=${page}&limit=${limit}`
    );
  },
};
