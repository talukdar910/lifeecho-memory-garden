import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/memory-likes")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setMemoryLike",
        input: z.object({ memoryId: z.uuid(), liked: z.boolean() }),
        output: z.object({ liked: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = input.liked
            ? await supabase
                .from("memory_likes")
                .upsert({ memory_id: input.memoryId, user_id: userId }, { onConflict: "memory_id,user_id", ignoreDuplicates: true })
            : await supabase.from("memory_likes").delete().eq("memory_id", input.memoryId).eq("user_id", userId);
          if (error) throw error;
          return { liked: input.liked };
        },
      }),
    ),
  },
});
