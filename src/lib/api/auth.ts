import { apiRequest } from "@/lib/api/client";
import type { AuthResponse, SendOtpResponse, User } from "@/types/api";

export const authApi = {
  sendOtp(phone: string) {
    return apiRequest<SendOtpResponse>("/auth/send-otp", {
      method: "POST",
      body: { phone },
      auth: false,
    });
  },

  verifyOtp(phone: string, otp: string, name?: string) {
    return apiRequest<AuthResponse>("/auth/verify-otp", {
      method: "POST",
      body: name ? { phone, otp, name } : { phone, otp },
      auth: false,
    });
  },

  firebaseLogin(idToken: string) {
    return apiRequest<AuthResponse>("/auth/firebase", {
      method: "POST",
      body: { idToken },
      auth: false,
    });
  },

  refresh(refreshToken: string) {
    return apiRequest<AuthResponse>("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
      auth: false,
    });
  },

  devDemoLogin() {
    return apiRequest<AuthResponse>("/auth/dev-demo-login", {
      method: "POST",
      body: {},
      auth: false,
      timeoutMs: 35000,
    });
  },

  getAuthMe() {
    return apiRequest<{ user: User }>("/auth/me");
  },
};
