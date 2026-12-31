import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View } from "react-native";
import * as Google from "expo-auth-session/providers/google";
import {
  exchangeGoogleIdTokenForFirebase,
  getGoogleClientIds,
  isFirebaseConfigured,
  signInWithGoogleWeb,
} from "@/lib/firebase";

interface GoogleSignInButtonProps {
  disabled?: boolean;
  onSuccessIdToken: (firebaseIdToken: string) => Promise<void>;
  onError: (message: string) => void;
}

function NativeGoogleAuthButton({
  disabled,
  androidClientId,
  iosClientId,
  webClientId,
  onSuccessIdToken,
  onError,
}: GoogleSignInButtonProps & {
  androidClientId: string;
  iosClientId: string;
  webClientId: string;
}) {
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    androidClientId: androidClientId || undefined,
    iosClientId: iosClientId || undefined,
    webClientId: webClientId || undefined,
  });

  useEffect(() => {
    if (!response || response.type !== "success") return;

    const idToken =
      response.params?.id_token || response.authentication?.idToken;
    if (!idToken) return;

    let active = true;
    void (async () => {
      try {
        const firebaseIdToken = await exchangeGoogleIdTokenForFirebase(idToken);
        if (active) {
          await onSuccessIdToken(firebaseIdToken);
        }
      } catch (err) {
        if (active) {
          onError(
            err instanceof Error
              ? err.message
              : "Could not complete Google Sign-In."
          );
        }
      } finally {
        if (active) {
          setBusy(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [response, onError, onSuccessIdToken]);

  const handlePress = async () => {
    setBusy(true);
    try {
      const res = await promptAsync();
      if (res.type === "error") {
        onError(res.error?.message ?? "Google Sign-In failed.");
        setBusy(false);
      } else if (res.type !== "success") {
        setBusy(false);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Google Sign-In failed.");
      setBusy(false);
    }
  };

  return (
    <Pressable
      disabled={disabled || busy || !request}
      onPress={() => {
        void handlePress();
      }}
      className={`min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-2xl border border-border bg-white px-5 py-3.5 active:opacity-90 ${
        disabled || busy ? "opacity-70" : ""
      }`}
    >
      {busy ? (
        <ActivityIndicator color="#0B3C5D" />
      ) : (
        <>
          <View className="h-6 w-6 items-center justify-center rounded-full bg-surface">
            <Text className="text-sm font-black text-navy">G</Text>
          </View>
          <Text className="text-base font-bold text-navy">
            Continue with Google
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function GoogleSignInButton({
  disabled,
  onSuccessIdToken,
  onError,
}: GoogleSignInButtonProps) {
  const [webBusy, setWebBusy] = useState(false);
  const { webClientId, androidClientId, iosClientId } = getGoogleClientIds();
  const firebaseReady = isFirebaseConfigured();

  if (Platform.OS === "web") {
    return (
      <Pressable
        disabled={disabled || webBusy}
        onPress={() => {
          if (!firebaseReady) {
            onError(
              "Add EXPO_PUBLIC_FIREBASE_* values to .env and restart Expo to enable Google Sign-In."
            );
            return;
          }
          setWebBusy(true);
          void (async () => {
            try {
              const firebaseIdToken = await signInWithGoogleWeb();
              await onSuccessIdToken(firebaseIdToken);
            } catch (err) {
              onError(
                err instanceof Error ? err.message : "Google Sign-In failed."
              );
            } finally {
              setWebBusy(false);
            }
          })();
        }}
        className={`min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-2xl border border-border bg-white px-5 py-3.5 active:opacity-90 ${
          disabled || webBusy ? "opacity-70" : ""
        }`}
      >
        {webBusy ? (
          <ActivityIndicator color="#0B3C5D" />
        ) : (
          <>
            <View className="h-6 w-6 items-center justify-center rounded-full bg-surface">
              <Text className="text-sm font-black text-navy">G</Text>
            </View>
            <Text className="text-base font-bold text-navy">
              Continue with Google
            </Text>
          </>
        )}
      </Pressable>
    );
  }

  const hasPlatformClientId =
    firebaseReady &&
    (Platform.OS === "android"
      ? Boolean(androidClientId)
      : Platform.OS === "ios"
        ? Boolean(iosClientId)
        : Boolean(webClientId));

  if (!hasPlatformClientId) {
    return (
      <Pressable
        disabled={disabled}
        onPress={() =>
          onError(
            Platform.OS === "android"
              ? "Add EXPO_PUBLIC_FIREBASE_* and EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID in .env to enable Google Sign-In on Android."
              : "Add EXPO_PUBLIC_FIREBASE_* and EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID in .env to enable Google Sign-In."
          )
        }
        className="min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-2xl border border-border bg-white px-5 py-3.5 active:opacity-90"
      >
        <View className="h-6 w-6 items-center justify-center rounded-full bg-surface">
          <Text className="text-sm font-black text-navy">G</Text>
        </View>
        <Text className="text-base font-bold text-navy">
          Continue with Google
        </Text>
      </Pressable>
    );
  }

  return (
    <NativeGoogleAuthButton
      disabled={disabled}
      androidClientId={androidClientId}
      iosClientId={iosClientId}
      webClientId={webClientId}
      onSuccessIdToken={onSuccessIdToken}
      onError={onError}
    />
  );
}
