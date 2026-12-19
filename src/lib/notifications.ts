import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { profileApi } from "@/lib/api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<{
  status: "registered" | "permission_denied" | "simulator" | "backend_pending";
  token?: string;
}> {
  if (Platform.OS === "web") {
    return { status: "simulator" };
  }

  if (!Device.isDevice) {
    return { status: "simulator" };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return { status: "permission_denied" };
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "MicroSave Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const tokenData = await Notifications.getExpoPushTokenAsync();
  const pushToken = tokenData.data;

  try {
    await profileApi.registerPushToken(pushToken, Platform.OS);
    return { status: "registered", token: pushToken };
  } catch {
    return { status: "backend_pending", token: pushToken };
  }
}
