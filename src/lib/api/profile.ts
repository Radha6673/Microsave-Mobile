import { apiRequest } from "@/lib/api/client";
import type {
  AppNotification,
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
    return apiRequest<{ notification: AppNotification }>(
      `/notifications/${notificationId}/read`,
      {
        method: "PATCH",
      }
    );
  },

  markAllNotificationsRead() {
    return apiRequest<{ message: string }>("/notifications/read-all", {
      method: "POST",
      body: {},
    });
  },

  registerPushToken(token: string, platform?: "web" | "android" | "ios") {
    return apiRequest<{ registered: boolean; registeredDevices: number }>(
      "/push/register",
      {
        method: "POST",
        body: { token, platform },
      }
    );
  },
};
