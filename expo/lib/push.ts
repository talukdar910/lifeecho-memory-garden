/**
 * Phone notifications for new messages, delivered through Firebase Cloud Messaging (Android).
 * The server sends to the channel and with the data keys named here; installed builds depend on both.
 */
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { registerPushDevice, removePushDevice } from "@/lib/api.gen";

/** Only Android builds carry the Firebase setup. */
export const pushSupported = Platform.OS === "android";
const CHANNEL = "messages";

export type PushChat = { conversationId: string; name: string; group: string; otherMemberId: string };

if (pushSupported) {
  // While the app is open its own alert shows the message, so the system stays quiet.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Android shows the permission prompt only once a channel exists. */
export async function prepareMessageChannel(): Promise<void> {
  if (!pushSupported) return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: "Messages",
    importance: Notifications.AndroidImportance.HIGH,
  });
}

async function deviceToken(): Promise<string | null> {
  try {
    const token = await Notifications.getDevicePushTokenAsync();
    return typeof token.data === "string" && token.data ? token.data : null;
  } catch {
    // A build without the Firebase setup has no address to give.
    return null;
  }
}

/** Tells the server this phone belongs to the signed-in member. Safe to call again. */
export async function registerThisPhone(): Promise<boolean> {
  if (!pushSupported) return false;
  await prepareMessageChannel();
  const token = await deviceToken();
  if (!token) return false;
  await registerPushDevice({ token, platform: "android" });
  return true;
}

/** Before signing out: this phone stops receiving the member's notifications. */
export async function forgetThisPhone(): Promise<void> {
  if (!pushSupported) return;
  const token = await deviceToken();
  if (token) await removePushDevice({ token });
}

/** The chat a tapped notification belongs to, or null when it is not a message notification. */
export function chatFromNotification(response: Notifications.NotificationResponse): PushChat | null {
  const request = response.notification.request;
  const remote = (request.trigger as { remoteMessage?: { data?: Record<string, unknown> } } | null)?.remoteMessage?.data;
  const data = { ...(remote ?? {}), ...((request.content.data ?? {}) as Record<string, unknown>) };
  const conversationId = data["conversationId"];
  if (typeof conversationId !== "string" || !conversationId) return null;
  const text = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : "");
  return { conversationId, name: text("name") || "Chat", group: text("group") === "1" ? "1" : "0", otherMemberId: text("otherMemberId") };
}
