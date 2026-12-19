import { apiRequest } from "@/lib/api/client";
import type { DashboardResponse, MilestonesResponse } from "@/types/api";

export const dashboardApi = {
  getDashboard() {
    return apiRequest<DashboardResponse>("/dashboard");
  },

  getMilestones() {
    return apiRequest<MilestonesResponse>("/milestones");
  },
};
