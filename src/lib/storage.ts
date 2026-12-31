import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const KEYS = {
  accessToken: "microsave_access_token",
  refreshToken: "microsave_refresh_token",
  user: "microsave_user",
  apiBaseUrl: "microsave_api_base_url",
} as const;

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors on web
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  async saveSession(accessToken: string, refreshToken: string, userJson?: string) {
    await setItem(KEYS.accessToken, accessToken);
    await setItem(KEYS.refreshToken, refreshToken);
    if (userJson) {
      await setItem(KEYS.user, userJson);
    }
  },
  async getAccessToken() {
    return getItem(KEYS.accessToken);
  },
  async getRefreshToken() {
    return getItem(KEYS.refreshToken);
  },
  async getUserJson() {
    return getItem(KEYS.user);
  },
  async saveUserJson(userJson: string) {
    await setItem(KEYS.user, userJson);
  },
  async clearSession() {
    await Promise.all([
      deleteItem(KEYS.accessToken),
      deleteItem(KEYS.refreshToken),
      deleteItem(KEYS.user),
    ]);
  },
  async getApiBaseUrl() {
    return getItem(KEYS.apiBaseUrl);
  },
  async saveApiBaseUrl(url: string | null) {
    if (!url) {
      await deleteItem(KEYS.apiBaseUrl);
      return;
    }
    await setItem(KEYS.apiBaseUrl, url);
  },
};
