import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { LivingVideo } from "@/lib/api-schemas/memory";
import { signMediaPaths, siteFileUrl } from "@/lib/media-links";
import { LIVING_SAMPLE_VIDEOS } from "@/lib/sample-videos";

export const Route = createFileRoute("/api/public/living-videos")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLivingVideos",
        output: z.object({ videos: z.array(LivingVideo) }),
        handler: async ({ supabase }) => {
          const [feed, blocks] = await Promise.all([
            supabase.rpc("community_feed", { _limit: 60 }),
            supabase.from("member_blocks").select("blocked_id"),
          ]);
          if (feed.error) throw feed.error;
          if (blocks.error) throw blocks.error;
          const blocked = new Set(blocks.data.map((b) => b.blocked_id));
          const rows = (feed.data ?? []).filter((row) => row.kind === "video" && row.media_path && !blocked.has(row.owner_id));
          const link = await signMediaPaths(supabase, rows.map((row) => row.media_path));
          const shared = rows.flatMap((row) => {
            const videoUrl = link(row.media_path);
            if (!videoUrl) return [];
            return [{
              id: row.id,
              authorName: row.author_name ?? "Member",
              title: row.title,
              body: row.body ?? null,
              videoUrl,
              date: row.created_at,
              location: row.author_country ?? null,
              fictional: false,
              memorialNumber: null,
            }];
          });
          const authored = LIVING_SAMPLE_VIDEOS.map((video) => ({
            id: video.id,
            authorName: video.name,
            title: video.title,
            body: video.body,
            videoUrl: siteFileUrl(video.url),
            date: video.date,
            location: video.location,
            fictional: true,
            memorialNumber: video.memorialNumber ?? null,
          }));
          return { videos: [...shared, ...authored] };
        },
      }),
    ),
  },
});
