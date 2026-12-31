import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { messageAlertText } from "@/lib/message-rules";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/firebase_messaging";
/** The phone app creates this notification channel; the name is fixed in installed builds. */
const ANDROID_CHANNEL = "messages";

/**
 * Sends a phone notification for a message to everyone else in its chat, once per message.
 * Call only with a sender ID verified from the caller's own token. Never throws: a failed notification
 * must not fail the message that was already sent.
 */
export async function pushNewMessage(messageId: string, senderId: string): Promise<void> {
  try {
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
    if (!lovableKey || !connectionKey) {
      console.error("[push] Firebase Cloud Messaging is not connected");
      return;
    }
    const { data, error } = await supabaseAdmin.rpc("claim_message_push", { _message: messageId, _sender: senderId });
    if (error) throw error;
    const targets = data ?? [];
    if (!targets.length) return;

    const stale: string[] = [];
    await Promise.all(
      targets.map(async (t) => {
        const text = messageAlertText({
          isGroup: t.is_group,
          name: t.is_group ? (t.group_title ?? "Group") : t.sender_name,
          senderName: t.sender_name,
          body: t.body,
        });
        const res = await fetch(`${GATEWAY_URL}/v1/projects/_/messages:send`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableKey}`,
            "X-Connection-Api-Key": connectionKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: {
              token: t.token,
              notification: text,
              // What the phone needs to open the chat; string values only.
              data: {
                conversationId: t.conversation_id,
                name: t.is_group ? (t.group_title ?? "Group") : t.sender_name,
                group: t.is_group ? "1" : "0",
                otherMemberId: t.is_group ? "" : t.sender_id,
              },
              // One notification per chat: a newer message replaces the older one.
              android: { priority: "HIGH", notification: { channel_id: ANDROID_CHANNEL, tag: t.conversation_id } },
            },
          }),
        });
        if (res.ok) return;
        const detail = await res.text();
        // The phone no longer has the app, or the address is not a real one.
        if (res.status === 404 || (res.status === 400 && /INVALID_ARGUMENT|UNREGISTERED/.test(detail))) stale.push(t.token);
        else console.error(`[push] send failed [${res.status}]: ${detail}`);
      }),
    );
    if (stale.length) {
      const { error: removeError } = await supabaseAdmin.from("push_devices").delete().in("token", stale);
      if (removeError) console.error("[push] could not remove stale devices", removeError);
    }
  } catch (error) {
    console.error("[push] notification failed", error);
  }
}
