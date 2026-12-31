import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  getDevicePushTokenAsync,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from "expo-notifications";
import { profileApi } from "@/lib/api";

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface PushRegistrationResult {
  status:
    | "registered"
    | "backend_pending"
    | "missing_project_id"
    | "permission_denied"
    | "simulator"
    | "error";
  token?: string;
  deviceToken?: string;
  projectId?: string;
  permissionStatus?: string;
  message: string;
}

export function getEasProjectId(): string | undefined {
  const extraEas = Constants.expoConfig?.extra as
    | { eas?: { projectId?: string } }
    | undefined;
  return extraEas?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function ensureNotificationChannelAsync() {
  if (Platform.OS === "android") {
    await setNotificationChannelAsync("default", {
      name: "MicroSave Reminders",
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#0B3C5D",
    });
  }
}

export async function getPushDiagnosticSnapshot() {
  const projectId = getEasProjectId();
  if (Platform.OS === "web") {
    return {
      platform: Platform.OS,
      isDevice: false,
      permissionStatus: "unsupported_on_web",
      projectId,
    };
  }
  const perms = await getPermissionsAsync();
  return {
    platform: Platform.OS,
    isDevice: Device.isDevice,
    permissionStatus: perms.status,
    projectId,
  };
}

export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === "web") {
    return {
      status: "simulator",
      permissionStatus: "unsupported_on_web",
      message: "Push tokens require a physical Android or iOS device.",
    };
  }

  if (!Device.isDevice) {
    return {
      status: "simulator",
      permissionStatus: "unavailable",
      message: "Push notifications require a physical device (not simulator).",
    };
  }

  await ensureNotificationChannelAsync();

  const { status: existingStatus } = await getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return {
      status: "permission_denied",
      permissionStatus: finalStatus,
      message: "Notification permission was denied in device settings.",
    };
  }

  let nativeToken: string | undefined;
  try {
    const devRes = await getDevicePushTokenAsync();
    if (typeof devRes.data === "string") {
      nativeToken = devRes.data;
    }
  } catch {
    // Optional: native FCM/APNs token may not be available in Expo Go
  }

  const projectId = getEasProjectId();
  if (!projectId) {
    return {
      status: "missing_project_id",
      deviceToken: nativeToken,
      permissionStatus: finalStatus,
      message:
        "EAS projectId not configured yet. Run `npx eas-cli@latest init` to generate ExpoPushToken, or use Local Test Notification below.",
    };
  }

  try {
    const tokenData = await getExpoPushTokenAsync({ projectId });
    const pushToken = tokenData.data;

    const platform = Platform.OS === "ios" ? "ios" : "android";
    try {
      const reg = await profileApi.registerPushToken(pushToken, platform);
      return {
        status: "registered",
        token: pushToken,
        deviceToken: nativeToken,
        projectId,
        permissionStatus: finalStatus,
        message: `ExpoPushToken synced (${reg.registeredDevices} registered device${reg.registeredDevices === 1 ? "" : "s"}).`,
      };
    } catch (err) {
      return {
        status: "backend_pending",
        token: pushToken,
        deviceToken: nativeToken,
        projectId,
        permissionStatus: finalStatus,
        message:
          err instanceof Error
            ? `Token generated; backend sync failed: ${err.message}`
            : "ExpoPushToken generated on device; backend sync pending.",
      };
    }
  } catch (err) {
    return {
      status: "error",
      deviceToken: nativeToken,
      projectId,
      permissionStatus: finalStatus,
      message:
        err instanceof Error
          ? err.message
          : "Failed to fetch ExpoPushToken on this device.",
    };
  }
}

export async function sendLocalTestNotification(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (Platform.OS === "web") {
    return {
      ok: false,
      message: "Local native notifications are available on Android & iOS.",
    };
  }

  await ensureNotificationChannelAsync();
  const { status: existingStatus } = await getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return {
      ok: false,
      message: "Notification permission denied. Enable it in Settings.",
    };
  }

  await scheduleNotificationAsync({
    content: {
      title: "MicroSave Streak Reminder",
      body: "Test alert: Save ₹10 today to keep your daily streak alive!",
      data: { route: "/save-modal", source: "local_test" },
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });

  return {
    ok: true,
    message: "Scheduled local test notification (fires in 2 seconds).",
  };
}

export async function sendRemoteExpoPushTest(
  expoPushToken: string
): Promise<{ ok: boolean; message: string }> {
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: expoPushToken,
      sound: "default",
      title: "MicroSave Push Test",
      body: "Remote Expo Push delivery is working on this device!",
      data: { source: "expo_push_test" },
    }),
  });

  if (!res.ok) {
    return {
      ok: false,
      message: `Expo Push API returned HTTP ${res.status}.`,
    };
  }
  return {
    ok: true,
    message: "Remote push dispatched via Expo Push Service!",
  };
}
