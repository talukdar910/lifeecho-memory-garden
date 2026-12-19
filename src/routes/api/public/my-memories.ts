import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MyMemory } from "@/lib/api-schemas/memory";
import { signMediaPaths } from "@/lib/media-links";

const PAGE_SIZE = 30;

export const Route = createFileRoute("/api/public/my-memories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyMemories",
        input: z.object({ offset: z.number().int().min(0).optional() }),
        output: z.object({ memories: z.array(MyMemory), total: z.number(), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          const { data, error, count } = await supabase
            .from("life_memories")
            .select("id, title, body, kind, emotion, privacy, media_path, memory_date, created_at", { count: "exact" })
            .eq("owner_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;
          const link = await signMediaPaths(supabase, data.map((row) => row.media_path));
          return {
            memories: data.map((row) => ({
              id: row.id,
              title: row.title,
              body: row.body,
              kind: row.kind,
              emotion: row.emotion,
              privacy: row.privacy,
              mediaUrl: link(row.media_path),
              memoryDate: row.memory_date,
              createdAt: row.created_at,
            })),
            total: count ?? data.length,
            nextOffset: data.length === PAGE_SIZE ? offset + data.length : null,
          };
        },
      }),
    ),
  },
});
