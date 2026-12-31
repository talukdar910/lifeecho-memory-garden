import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { MemoryComment } from "@/lib/api-schemas/memory";
import { signMediaPaths } from "@/lib/media-links";
import { MAX_COMMENT_LENGTH } from "@/lib/memory-rules";

export const Route = createFileRoute("/api/public/memory-comments")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMemoryComments",
        input: z.object({ memoryId: z.uuid() }),
        output: z.object({ comments: z.array(MemoryComment) }),
        handler: async ({ input, supabase, userId }) => {
          const [list, blocks] = await Promise.all([
            supabase.rpc("memory_comment_list", { _memory: input.memoryId }),
            supabase.from("member_blocks").select("blocked_id"),
          ]);
          if (list.error) throw list.error;
          if (blocks.error) throw blocks.error;
          const blocked = new Set(blocks.data.map((b) => b.blocked_id));
          const rows = (list.data ?? []).filter((row) => !blocked.has(row.author_id));
          const link = await signMediaPaths(supabase, rows.map((row) => row.author_avatar));
          return {
            comments: rows.map((row) => ({
              id: row.id,
              authorId: row.author_id,
              authorName: row.author_name ?? "Member",
              authorAvatarUrl: link(row.author_avatar),
              body: row.body,
              createdAt: row.created_at,
              mine: row.author_id === userId,
            })),
          };
        },
      }),
      apiPost({
        name: "addMemoryComment",
        input: z.object({ memoryId: z.uuid(), body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH) }),
        output: MemoryComment,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("memory_comments")
            .insert({ memory_id: input.memoryId, author_id: userId, body: input.body })
            .select("id, body, created_at")
            .single();
          if (error) throw error;
          const { data: rows } = await supabase.rpc("memory_comment_list", { _memory: input.memoryId });
          const saved = rows?.find((row) => row.id === data.id);
          const link = await signMediaPaths(supabase, [saved?.author_avatar]);
          return {
            id: data.id,
            authorId: userId,
            authorName: saved?.author_name ?? "You",
            authorAvatarUrl: link(saved?.author_avatar),
            body: data.body,
            createdAt: data.created_at,
            mine: true,
          };
        },
      }),
      apiDelete({
        name: "deleteMemoryComment",
        input: z.object({ commentId: z.uuid() }),
        output: z.object({ ok: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("memory_comments")
            .delete()
            .eq("id", input.commentId)
            .eq("author_id", userId)
            .select("id");
          if (error) throw error;
          if (!data.length) throw apiError(404, "Comment not found");
          return { ok: true as const };
        },
      }),
    ),
  },
});
