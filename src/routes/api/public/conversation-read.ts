import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/conversation-read")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "markConversationRead",
        input: z.object({ conversationId: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("mark_conversation_read", { _conversation: input.conversationId });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
