import { apiRequest } from "@/lib/api/client";
import type {
  NotificationsResponse,
  UpdateMePayload,
  User,
} from "@/types/api";

export const profileApi = {
  getMe() {
    return apiRequest<{ user: User }>("/me");
  },

  updateMe(payload: UpdateMePayload) {
    return apiRequest<{ user: User }>("/me", {
      method: "PATCH",
      body: payload,
    });
  },

  getNotifications() {
    return apiRequest<NotificationsResponse>("/notifications");
  },

  markNotificationRead(notificationId: string) {
    return apiRequest<{ ok?: boolean }>(`/notifications/${notificationId}/read`, {
      method: "PATCH",
    });
  },

  registerPushToken(token: string, platform: string) {
    return apiRequest<{ registered?: boolean }>("/push/register", {
      method: "POST",
      body: { token, platform },
    });
  },
};
