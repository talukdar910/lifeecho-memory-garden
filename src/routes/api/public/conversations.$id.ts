import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ChatMember } from "@/lib/api-schemas/message";
import { signMediaPaths } from "@/lib/media-links";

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
