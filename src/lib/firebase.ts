import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import type { Auth, Persistence } from "firebase/auth";

const PENDING_EMAIL_KEY = "microsave_firebase_pending_email";

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export function getFirebaseConfig(
  override?: Partial<FirebaseClientConfig>
): FirebaseClientConfig {
  return {
    apiKey: override?.apiKey ?? process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain:
      override?.authDomain ?? process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId:
      override?.projectId ?? process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket:
      override?.storageBucket ??
      process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ??
      "",
    messagingSenderId:
      override?.messagingSenderId ??
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ??
      "",
    appId: override?.appId ?? process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? "",
  };
}

export function isFirebaseConfigured(
  cfg: FirebaseClientConfig = getFirebaseConfig()
): boolean {
  return Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export function getGoogleClientIds(override?: {
  webClientId?: string;
  androidClientId?: string;
  iosClientId?: string;
}) {
  return {
    webClientId:
      override?.webClientId ??
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ??
      "",
    androidClientId:
      override?.androidClientId ??
      process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ??
      "",
    iosClientId:
      override?.iosClientId ??
      process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ??
      "",
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase config missing. Add EXPO_PUBLIC_FIREBASE_* values in .env and restart Expo."
    );
  }
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(getFirebaseConfig());
  return cachedApp;
}

export function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  const app = getFirebaseApp();

  if (Platform.OS === "web") {
    cachedAuth = FirebaseAuth.getAuth(app);
    return cachedAuth;
  }

  const authMod = FirebaseAuth as typeof FirebaseAuth & {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
  };

  try {
    if (typeof authMod.getReactNativePersistence === "function") {
      cachedAuth = FirebaseAuth.initializeAuth(app, {
        persistence: authMod.getReactNativePersistence(AsyncStorage),
      });
      return cachedAuth;
    }
  } catch {
    // Already initialized; fall back to getAuth(app)
  }

  cachedAuth = FirebaseAuth.getAuth(app);
  return cachedAuth;
}

export function getEmailLinkContinueUrl(overrideUrl?: string): string {
  const configured = (
    overrideUrl ??
    process.env.EXPO_PUBLIC_EMAIL_LINK_CONTINUE_URL ??
    ""
  ).trim();
  if (configured) return configured;

  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.origin}/auth-callback`;
  }
  return Linking.createURL("auth-callback");
}

export async function getPendingEmailForLink(): Promise<string | null> {
  return AsyncStorage.getItem(PENDING_EMAIL_KEY);
}

export async function sendFirebaseEmailLink(email: string): Promise<string> {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes("@")) {
    throw new Error("Please enter a valid email address.");
  }

  const auth = getFirebaseAuth();
  const continueUrl = getEmailLinkContinueUrl();

  await FirebaseAuth.sendSignInLinkToEmail(auth, trimmed, {
    url: continueUrl,
    handleCodeInApp: true,
    android: {
      packageName: "com.microsave.mobile",
      installApp: true,
    },
    iOS: {
      bundleId: "com.microsave.mobile",
    },
  });

  await AsyncStorage.setItem(PENDING_EMAIL_KEY, trimmed);
  return continueUrl;
}

export function isFirebaseEmailSignInLink(url: string): boolean {
  if (!url || !isFirebaseConfigured()) return false;
  try {
    const auth = getFirebaseAuth();
    return FirebaseAuth.isSignInWithEmailLink(auth, url);
  } catch {
    return false;
  }
}

export async function completeFirebaseEmailLink(
  url: string,
  explicitEmail?: string
): Promise<{ idToken: string; email: string }> {
  const auth = getFirebaseAuth();
  if (!FirebaseAuth.isSignInWithEmailLink(auth, url)) {
    throw new Error("Invalid or expired Firebase sign-in link.");
  }

  const email =
    explicitEmail?.trim() || (await AsyncStorage.getItem(PENDING_EMAIL_KEY)) || "";
  if (!email) {
    throw new Error("EMAIL_REQUIRED");
  }

  const cred = await FirebaseAuth.signInWithEmailLink(auth, email, url);
  await AsyncStorage.removeItem(PENDING_EMAIL_KEY);
  const idToken = await cred.user.getIdToken();
  return { idToken, email };
}

export async function signInWithGoogleWeb(): Promise<string> {
  const auth = getFirebaseAuth();
  const provider = new FirebaseAuth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await FirebaseAuth.signInWithPopup(auth, provider);
  return cred.user.getIdToken();
}

export async function exchangeGoogleIdTokenForFirebase(
  googleIdToken: string
): Promise<string> {
  const auth = getFirebaseAuth();
  const credential = FirebaseAuth.GoogleAuthProvider.credential(googleIdToken);
  const cred = await FirebaseAuth.signInWithCredential(auth, credential);
  return cred.user.getIdToken();
}
