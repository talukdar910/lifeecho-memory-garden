import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { MyMemory } from "@/lib/api-schemas/memory";
import { DEFAULT_PRIVACY, isTextKind, MEMORY_KINDS } from "@/lib/memory-rules";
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
      apiPost({
        name: "createMemory",
        input: z.object({
          title: z.string().trim().min(1).max(120),
          body: z.string().trim().max(5000).optional(),
          privacy: z.enum(["private", "legacy", "public"]).optional(),
          kind: z.enum(MEMORY_KINDS).optional(),
          /** A path from createMediaUpload with purpose "memory"; required for photo, video and audio. */
          mediaPath: z.string().optional(),
        }),
        output: MyMemory,
        handler: async ({ input, supabase, userId }) => {
          const kind = input.kind ?? "story";
          const text = isTextKind(kind);
          if (text && !input.body) throw apiError(400, "Write a few words about this memory.");
          if (text && input.mediaPath) throw apiError(400, "A written memory has no attachment.");
          if (!text && !input.mediaPath?.startsWith(`${userId}/memories/`)) throw apiError(400, "Attach the file for this memory.");
          const { data, error } = await supabase
            .from("life_memories")
            .insert({
              owner_id: userId,
              kind,
              title: input.title,
              body: input.body || null,
              media_path: input.mediaPath ?? null,
              privacy: input.privacy ?? DEFAULT_PRIVACY,
            })
            .select("id, title, body, kind, emotion, privacy, media_path, memory_date, created_at")
            .single();
          if (error) throw error;
          const link = await signMediaPaths(supabase, [data.media_path]);
          return {
            id: data.id,
            title: data.title,
            body: data.body,
            kind: data.kind,
            emotion: data.emotion,
            privacy: data.privacy,
            mediaUrl: link(data.media_path),
            memoryDate: data.memory_date,
            createdAt: data.created_at,
          };
        },
      }),
    ),
  },
});
