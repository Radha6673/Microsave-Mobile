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

  update(
    goalId: string,
    payload: Partial<CreateGoalPayload> & {
      status?: "active" | "paused" | "archived";
    }
  ) {
    return apiRequest<{ goal: Goal }>(`/goals/${goalId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  archive(goalId: string) {
    return apiRequest<{ goal: Goal }>(`/goals/${goalId}`, {
      method: "PATCH",
      body: { status: "archived" },
    });
  },
};
