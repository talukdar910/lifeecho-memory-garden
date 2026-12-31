import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { MyMemory } from "@/lib/api-schemas/memory";
import { signMediaPaths } from "@/lib/media-links";
import { PRIVACY_OPTIONS } from "@/lib/memory-rules";

export const Route = createFileRoute("/api/public/my-memories/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateMyMemory",
        input: z.object({ id: z.uuid(), privacy: z.enum(PRIVACY_OPTIONS) }),
        output: MyMemory,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("life_memories")
            .update({ privacy: input.privacy })
            .eq("id", input.id)
            .eq("owner_id", userId)
            .select("id, title, body, kind, emotion, privacy, media_path, memory_date, created_at")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Memory not found");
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
      apiDelete({
        name: "deleteMyMemory",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("life_memories")
            .delete()
            .eq("id", input.id)
            .eq("owner_id", userId)
            .select("media_path");
          if (error) throw error;
          if (!data.length) throw apiError(404, "Memory not found");
          const stored = data.map((row) => row.media_path).filter((path): path is string => !!path && path.startsWith(`${userId}/`));
          if (stored.length) await supabase.storage.from("memories").remove(stored);
          return { ok: true as const };
        },
      }),
    ),
  },
});
