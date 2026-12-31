import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Conversation } from "@/lib/api-schemas/message";
import { signMediaPaths } from "@/lib/media-links";
import { MAX_GROUP_MEMBERS, MAX_GROUP_NAME_LENGTH, conversationName, isGroupChat, validateNewChat } from "@/lib/message-rules";

export const Route = createFileRoute("/api/public/conversations")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        output: z.object({ conversations: z.array(Conversation), unreadTotal: z.number() }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.rpc("conversation_list");
          if (error) throw error;
          const rows = data ?? [];
          const link = await signMediaPaths(supabase, rows.map((row) => row.other_avatar));
          const conversations = rows.map((row) => ({
            id: row.id,
            isGroup: row.is_group,
            name: conversationName({ isGroup: row.is_group, title: row.title ?? null, otherName: row.other_name ?? null }),
            avatarUrl: link(row.other_avatar),
            otherMemberId: row.other_id ?? null,
            memberCount: Number(row.member_count ?? 0),
            lastMessage: row.last_body ?? null,
            lastMessageMine: !!row.last_sender_id && row.last_sender_id === userId,
            lastSenderName: row.last_sender_name ?? null,
            lastMessageAt: row.last_message_at,
            unreadCount: Number(row.unread_count ?? 0),
          }));
          return { conversations, unreadTotal: conversations.reduce((sum, c) => sum + c.unreadCount, 0) };
        },
      }),
      apiPost({
        name: "startConversation",
        input: z.object({
          memberIds: z.array(z.uuid()).min(1).max(MAX_GROUP_MEMBERS - 1),
          groupName: z.string().trim().max(MAX_GROUP_NAME_LENGTH).optional(),
        }),
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const others = [...new Set(input.memberIds)].filter((id) => id !== userId);
          const problem = validateNewChat(others.length, input.groupName ?? "");
          if (problem) throw apiError(400, problem);
          const group = isGroupChat(others.length);
          const { data, error } = await supabase.rpc("start_conversation", {
            _member_ids: others,
            _is_group: group,
            ...(group && input.groupName ? { _title: input.groupName } : {}),
          });
          if (error?.code === "42501") throw apiError(403, "One of these members cannot be messaged");
          if (error) throw error;
          return { conversationId: data };
        },
      }),
    ),
  },
});
