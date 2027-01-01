import { router, useGlobalSearchParams, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { listConversations } from "@/lib/sample-data";
import { messageAlertLine, newMessageAlerts } from "@/lib/message-alerts";
import { setUnreadTotal } from "@/lib/unread";
import { useSignedIn } from "@/lib/use-signed-in";

const CHECK_MS = 15_000;

/** While the app is open and someone is signed in, shows an alert when a message arrives in a chat that isn't on screen. */
export function MessageAlerts() {
  const signedIn = useSignedIn() === "yes";
  const pathname = usePathname();
  const { conversationId } = useGlobalSearchParams<{ conversationId?: string }>();
  const toast = useToast();
  const where = useRef({ pathname, conversationId });
  where.current = { pathname, conversationId };

  useEffect(() => {
    if (!signedIn) return;
    let seen: Map<string, number> | null = null;
    let stopped = false;
    const check = async () => {
      if (AppState.currentState !== "active") return;
      try {
        const { conversations, unreadTotal } = await listConversations();
        setUnreadTotal(unreadTotal);
        if (stopped) return;
        const here = where.current;
        const openId = here.pathname === "/chat" ? (here.conversationId ?? null) : null;
        // The chat list already shows what arrived.
        const alerts = here.pathname === "/messages" ? [] : newMessageAlerts(seen, conversations, openId);
        seen = new Map(conversations.map((c) => [c.id, c.unreadCount]));
        for (const c of alerts) {
          toast.show({
            message: messageAlertLine(c),
            symbol: "bubble.left",
            action: {
              label: "Open",
              onPress: () =>
                router.push({
                  pathname: "/chat",
                  params: { conversationId: c.id, name: c.name, group: c.isGroup ? "1" : "0", otherMemberId: c.otherMemberId ?? "" },
                }),
            },
          });
        }
      } catch {
        // Offline or signed out: the next check tries again.
      }
    };
    void check();
    const timer = setInterval(() => void check(), CHECK_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [signedIn, toast]);

  return null;
}
