import { apiRequest } from "@/lib/api/client";
import type { CreateGoalPayload, Goal } from "@/types/api";

export const goalsApi = {
  list() {
    return apiRequest<{ goals: Goal[] }>("/goals");
  },

  create(payload: CreateGoalPayload) {
    return apiRequest<{ goal: Goal }>("/goals", {
      method: "POST",
      body: payload,
    });
  },

  update(goalId: string, payload: Partial<CreateGoalPayload> & { status?: string }) {
    return apiRequest<{ goal: Goal }>(`/goals/${goalId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  remove(goalId: string) {
    return apiRequest<{ deleted?: boolean }>(`/goals/${goalId}`, {
      method: "DELETE",
    });
  },
};
