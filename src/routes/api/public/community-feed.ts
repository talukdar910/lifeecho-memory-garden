import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { FeedPost } from "@/lib/api-schemas/memory";
import { signMediaPaths } from "@/lib/media-links";

const PAGE_SIZE = 12;

export const Route = createFileRoute("/api/public/community-feed")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCommunityFeed",
        input: z.object({ before: z.string().optional() }),
        output: z.object({ posts: z.array(FeedPost), nextBefore: z.string().nullable() }),
        handler: async ({ input, supabase }) => {
          const [feed, blocks] = await Promise.all([
            supabase.rpc("community_feed", { _limit: PAGE_SIZE, ...(input.before ? { _before: input.before } : {}) }),
            supabase.from("member_blocks").select("blocked_id"),
          ]);
          if (feed.error) throw feed.error;
          if (blocks.error) throw blocks.error;
          const rows = feed.data ?? [];
          const blocked = new Set(blocks.data.map((b) => b.blocked_id));
          const visible = rows.filter((row) => !blocked.has(row.owner_id));
          const link = await signMediaPaths(
            supabase,
            visible.flatMap((row) => [row.media_path, row.author_avatar]),
          );
          return {
            posts: visible.map((row) => ({
              id: row.id,
              authorId: row.owner_id,
              authorName: row.author_name ?? "Member",
              authorCountry: row.author_country ?? null,
              authorAvatarUrl: link(row.author_avatar),
              title: row.title,
              body: row.body ?? null,
              kind: row.kind,
              emotion: row.emotion ?? null,
              mediaUrl: link(row.media_path),
              memoryDate: row.memory_date ?? null,
              createdAt: row.created_at,
              likeCount: Number(row.like_count ?? 0),
              commentCount: Number(row.comment_count ?? 0),
              likedByMe: row.liked_by_me === true,
            })),
            nextBefore: rows.length === PAGE_SIZE ? (rows.at(-1)?.created_at ?? null) : null,
          };
        },
      }),
    ),
  },
});
