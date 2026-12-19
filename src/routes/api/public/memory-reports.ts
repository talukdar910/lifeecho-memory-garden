import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/memory-reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportMemory",
        input: z.object({ memoryId: z.uuid(), reason: z.string().trim().min(3).max(500) }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("report_memory", { _memory_id: input.memoryId, _reason: input.reason });
          if (error) throw error;
          return { ok: true as const };
        },
      }),
    ),
  },
});
