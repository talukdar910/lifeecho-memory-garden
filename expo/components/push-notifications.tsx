import * as Notifications from "expo-notifications";
import { router, useRootNavigationState } from "expo-router";
import { useEffect, useRef } from "react";

import { useNotificationPermission } from "@/lib/os/notifications";
import { chatFromNotification, pushSupported, registerThisPhone, type PushChat } from "@/lib/push";
import { useSampleData } from "@/lib/sample-data";
import { useSignedIn } from "@/lib/use-signed-in";

/**
 * Mounted once in the root layout. Keeps this phone registered for the signed-in member while notifications
 * are allowed, and opens the chat when a message notification is tapped.
 */
export function PushNotifications() {
  // The made-up member in store screenshots has no phone to register.
  const sample = useSampleData();
  const signedIn = useSignedIn() === "yes" && !sample;
  const { allowed } = useNotificationPermission();
  const ready = useRootNavigationState()?.key != null;
  const pending = useRef<PushChat | null>(null);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    if (!pushSupported || !signedIn || !allowed) return;
    const register = () => void registerThisPhone().catch(() => undefined);
    register();
    // Firebase replaces a phone's address now and then.
    const sub = Notifications.addPushTokenListener(register);
    return () => sub.remove();
  }, [signedIn, allowed]);

  useEffect(() => {
    if (!pushSupported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const key = `${response.notification.request.identifier}|${response.notification.date}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);
      const chat = chatFromNotification(response);
      if (!chat) return;
      if (ready && signedIn) router.push({ pathname: "/chat", params: chat });
      else pending.current = chat;
    };
    // A tap that started the app arrives before this mounts.
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [ready, signedIn]);

  useEffect(() => {
    if (!ready || !signedIn || !pending.current) return;
    const chat = pending.current;
    pending.current = null;
    router.push({ pathname: "/chat", params: chat });
  }, [ready, signedIn]);

  return null;
}
