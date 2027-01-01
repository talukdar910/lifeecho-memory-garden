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
          const link = await signMediaPaths(supabase, rows.flatMap((row) => [row.sender_avatar, row.attachment_path]));
          return {
            messages: rows.map((row) => ({
              id: row.id,
              senderId: row.sender_id,
              senderName: row.sender_name ?? "Former member",
              senderAvatarUrl: link(row.sender_avatar),
              body: row.body,
              attachmentUrl: link(row.attachment_path),
              attachmentKind: row.attachment_kind === "image" ? ("image" as const) : row.attachment_kind === "audio" ? ("audio" as const) : null,
              createdAt: row.created_at,
              mine: row.sender_id === userId,
            })),
            nextBefore: rows.length === PAGE_SIZE ? (rows.at(-1)?.created_at ?? null) : null,
          };
        },
      }),
      apiPost({
        name: "sendConversationMessage",
        // Text, or a photo or voice message already sent to the place `createMediaUpload` gave, or both.
        input: z.object({
          conversationId: z.uuid(),
          body: z.string().trim().max(MAX_MESSAGE_LENGTH),
          attachmentPath: z.string().max(300).optional(),
          attachmentKind: z.enum(["image", "audio"]).optional(),
        }),
        output: z.object({ messageId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const attachment = input.attachmentPath && input.attachmentKind
            ? { _attachment_path: input.attachmentPath, _attachment_kind: input.attachmentKind }
            : {};
          if (!input.body && !("_attachment_path" in attachment)) throw apiError(400, "Write a message first");
          const { data, error } = await supabase.rpc("send_message", { _conversation: input.conversationId, _body: input.body, ...attachment });
          if (error?.code === "42501") throw apiError(403, "This member can no longer receive messages");
          if (error?.code === "22023") throw apiError(400, "Attachments are photos or voice messages up to 10 MB");
          if (error) throw error;
          if (userId) await pushNewMessage(data, userId);
          return { messageId: data };
        },
      }),
    ),
  },
});
