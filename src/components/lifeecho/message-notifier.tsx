import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { conversationName, messageAlertText, newMessageAlerts } from "@/lib/message-rules";
import { conversationsQuery, useMessagesRealtime } from "@/lib/messages";

/** Shows an alert when a message arrives in a chat the member isn't looking at. Mounted once for member pages. */
export function MessageNotifier() {
  const { data } = useQuery(conversationsQuery());
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const seen = useRef<Map<string, number> | null>(null);
  const path = useRef(pathname);
  path.current = pathname;

  useMessagesRealtime(null);

  useEffect(() => {
    if (!data) return;
    const rows = data.map((c) => ({ ...c, unreadCount: Number(c.unread_count ?? 0) }));
    const here = path.current;
    const openId = here.startsWith("/messages/") ? here.slice("/messages/".length) : null;
    // The chat list already shows what arrived.
    const alerts = here === "/messages" ? [] : newMessageAlerts(seen.current, rows, openId);
    seen.current = new Map(rows.map((c) => [c.id, c.unreadCount]));
    for (const c of alerts) {
      const text = messageAlertText({
        isGroup: c.is_group,
        name: conversationName({ isGroup: c.is_group, title: c.title, otherName: c.other_name }),
        senderName: c.last_sender_name,
        body: c.last_body,
      });
      toast(text.title, {
        id: `message-${c.id}`,
        description: text.body,
        duration: 8000,
        action: { label: "Open", onClick: () => void navigate({ to: "/messages/$conversationId", params: { conversationId: c.id } }) },
      });
    }
  }, [data, navigate]);

  return null;
}
