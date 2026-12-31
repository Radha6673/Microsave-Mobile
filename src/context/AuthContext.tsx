import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi, profileApi, setOnUnauthorized } from "@/lib/api";
import { setApiBaseUrl } from "@/lib/config";
import { tokenStorage } from "@/lib/storage";
import type { AuthResponse, User } from "@/types/api";

interface AuthContextValue {
  user: User | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  loginWithDemo: () => Promise<User>;
  verifyOtp: (phone: string, otp: string, name?: string) => Promise<User>;
  loginWithFirebase: (idToken: string) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  setUserLocal: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const persistAuth = useCallback(async (res: AuthResponse) => {
    await tokenStorage.saveSession(
      res.accessToken,
      res.refreshToken,
      JSON.stringify(res.user)
    );
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await tokenStorage.clearSession();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      queryClient.clear();
    });
    return () => setOnUnauthorized(null);
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedApiUrl, token, cachedUser] = await Promise.all([
          tokenStorage.getApiBaseUrl(),
          tokenStorage.getAccessToken(),
          tokenStorage.getUserJson(),
        ]);
        if (!active) return;
        if (savedApiUrl) {
          setApiBaseUrl(savedApiUrl);
        }

        if (token && cachedUser) {
          setUser(JSON.parse(cachedUser) as User);
          // Silently sync fresh profile in background
          profileApi
            .getMe()
            .then(async (res) => {
              if (!active) return;
              setUser(res.user);
              await tokenStorage.saveUserJson(JSON.stringify(res.user));
            })
            .catch(() => {
              // Handled by apiRequest 401 listener if expired
            });
        }
      } catch {
        await tokenStorage.clearSession();
      } finally {
        if (active) setIsHydrated(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const loginWithDemo = useCallback(async () => {
    const res = await authApi.devDemoLogin();
    return persistAuth(res);
  }, [persistAuth]);

  const verifyOtp = useCallback(
    async (phone: string, otp: string, name?: string) => {
      const res = await authApi.verifyOtp(phone, otp, name);
      return persistAuth(res);
    },
    [persistAuth]
  );

  const loginWithFirebase = useCallback(
    async (idToken: string) => {
      const res = await authApi.firebaseLogin(idToken);
      return persistAuth(res);
    },
    [persistAuth]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await profileApi.getMe();
      setUser(res.user);
      await tokenStorage.saveUserJson(JSON.stringify(res.user));
      return res.user;
    } catch {
      return null;
    }
  }, []);

  const setUserLocal = useCallback((nextUser: User) => {
    setUser(nextUser);
    tokenStorage.saveUserJson(JSON.stringify(nextUser)).catch(() => {});
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isHydrated,
      isAuthenticated: Boolean(user),
      loginWithDemo,
      verifyOtp,
      loginWithFirebase,
      refreshUser,
      setUserLocal,
      logout,
    }),
    [
      user,
      isHydrated,
      loginWithDemo,
      verifyOtp,
      loginWithFirebase,
      refreshUser,
      setUserLocal,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
