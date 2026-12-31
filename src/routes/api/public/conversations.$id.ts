import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatMember } from "@/lib/api-schemas/message";
import { signMediaPaths } from "@/lib/media-links";
import { MAX_GROUP_MEMBERS } from "@/lib/message-rules";

export const Route = createFileRoute("/api/public/conversations/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversationMembers",
        input: z.object({ id: z.uuid() }),
        output: z.object({ members: z.array(ChatMember) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.rpc("conversation_member_list", { _conversation: input.id });
          if (error) throw error;
          const rows = data ?? [];
          if (!rows.length) throw apiError(404, "Chat not found");
          const link = await signMediaPaths(supabase, rows.map((row) => row.avatar_path));
          return {
            members: rows.map((row) => ({
              id: row.user_id,
              name: row.full_name ?? "Former member",
              avatarUrl: link(row.avatar_path),
              me: row.user_id === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addConversationMembers",
        input: z.object({ id: z.uuid(), memberIds: z.array(z.uuid()).min(1).max(MAX_GROUP_MEMBERS - 1) }),
        output: z.object({ added: z.number() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("add_conversation_members", {
            _conversation: input.id,
            _member_ids: [...new Set(input.memberIds)],
          });
          if (error?.code === "42501") throw apiError(403, "These members cannot be added to this group");
          if (error?.code === "22023") throw apiError(400, error.message);
          if (error) throw error;
          return { added: data };
        },
      }),
      apiDelete({
        name: "leaveConversation",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("leave_conversation", { _conversation: input.id });
          if (error?.code === "42501") throw apiError(404, "Group not found");
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
