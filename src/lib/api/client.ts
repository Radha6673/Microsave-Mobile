import { Platform } from "react-native";
import { getApiBaseUrl } from "@/lib/config";
import { tokenStorage } from "@/lib/storage";
import type { AuthResponse } from "@/types/api";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedListener = () => void;
let onUnauthorizedListener: UnauthorizedListener | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setOnUnauthorized(listener: UnauthorizedListener | null) {
  onUnauthorizedListener = listener;
}

async function performRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) return null;

      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return null;
      const data = (await res.json()) as Partial<AuthResponse>;
      if (!data.accessToken) return null;

      await tokenStorage.saveSession(
        data.accessToken,
        data.refreshToken ?? refreshToken,
        data.user ? JSON.stringify(data.user) : undefined
      );
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  _retried?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    auth = true,
    timeoutMs = 25000,
    _retried = false,
  } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  const baseUrl = getApiBaseUrl();
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError(
        408,
        "TIMEOUT",
        `Server at ${baseUrl} is waking up or taking too long. Please try again.`
      );
    }
    if (Platform.OS === "web") {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "browser";
      throw new ApiError(
        0,
        "NETWORK_ERROR",
        `Cannot reach ${baseUrl}. Server may be offline or blocking CORS for ${origin}. Allow this origin on the backend or test on Expo Go.`
      );
    }
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      `Unable to reach ${baseUrl}. Check your internet or local Wi-Fi server.`
    );
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401 && auth && !_retried) {
    const newAccessToken = await performRefresh();
    if (newAccessToken) {
      return apiRequest<T>(path, { ...options, _retried: true });
    }
    await tokenStorage.clearSession();
    onUnauthorizedListener?.();
  }

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { message: text };
    }
  }

  if (!response.ok) {
    const errObj = parsed.error as
      | { code?: string; message?: string; details?: unknown }
      | undefined;
    throw new ApiError(
      response.status,
      errObj?.code ?? `HTTP_${response.status}`,
      errObj?.message ??
        (typeof parsed.message === "string"
          ? parsed.message
          : `Request failed (${response.status})`),
      errObj?.details
    );
  }

  return parsed as T;
}

export function isRouteUnavailableError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}
