import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra as
  | { apiBaseUrl?: string }
  | undefined;

export const API_BASE_URL = (
  extra?.apiBaseUrl ?? "https://micro-savings-izyl.onrender.com/api"
).replace(/\/+$/, "");

export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";
