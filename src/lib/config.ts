import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra as
  | { apiBaseUrl?: string }
  | undefined;

export const DEFAULT_API_BASE_URL = (
  extra?.apiBaseUrl ?? "https://micro-savings-izyl.onrender.com/api"
).replace(/\/+$/, "");

let activeApiBaseUrl = DEFAULT_API_BASE_URL;

export function getApiBaseUrl(): string {
  return activeApiBaseUrl;
}

export function setApiBaseUrl(url: string | null | undefined): string {
  const trimmed = (url ?? "").trim().replace(/\/+$/, "");
  activeApiBaseUrl = trimmed || DEFAULT_API_BASE_URL;
  return activeApiBaseUrl;
}

export const API_BASE_URL = DEFAULT_API_BASE_URL;

export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0";
