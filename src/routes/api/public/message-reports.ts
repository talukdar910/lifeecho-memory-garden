import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/message-reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportMessage",
        input: z.object({ messageId: z.uuid(), reason: z.string().trim().min(3).max(500) }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("report_message", { _message_id: input.messageId, _reason: input.reason });
          if (error?.code === "42501") throw apiError(404, "Message not found");
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
