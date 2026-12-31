import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatMessage } from "@/lib/api-schemas/message";
import { signMediaPaths } from "@/lib/media-links";
import { pushNewMessage } from "@/lib/message-push.server";
import { MAX_MESSAGE_LENGTH } from "@/lib/message-rules";

const PAGE_SIZE = 50;

export const Route = createFileRoute("/api/public/conversation-messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversationMessages",
        input: z.object({ conversationId: z.uuid(), before: z.string().optional() }),
        // Newest first; `nextBefore` loads the page of earlier messages.
        output: z.object({ messages: z.array(ChatMessage), nextBefore: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.rpc("conversation_messages", {
            _conversation: input.conversationId,
            _limit: PAGE_SIZE,
            ...(input.before ? { _before: input.before } : {}),
          });
          if (error) throw error;
          const rows = data ?? [];
          const link = await signMediaPaths(supabase, rows.map((row) => row.sender_avatar));
          return {
            messages: rows.map((row) => ({
              id: row.id,
              senderId: row.sender_id,
              senderName: row.sender_name ?? "Former member",
              senderAvatarUrl: link(row.sender_avatar),
              body: row.body,
              createdAt: row.created_at,
              mine: row.sender_id === userId,
            })),
            nextBefore: rows.length === PAGE_SIZE ? (rows.at(-1)?.created_at ?? null) : null,
          };
        },
      }),
      apiPost({
        name: "sendConversationMessage",
        input: z.object({ conversationId: z.uuid(), body: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH) }),
        output: z.object({ messageId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.rpc("send_message", { _conversation: input.conversationId, _body: input.body });
          if (error?.code === "42501") throw apiError(403, "This member can no longer receive messages");
          if (error) throw error;
          if (userId) await pushNewMessage(data, userId);
          return { messageId: data };
        },
      }),
    ),
  },
});
