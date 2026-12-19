import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { signMediaPaths } from "@/lib/media-links";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyProfile",
        output: z.object({
          id: z.uuid(),
          name: z.string().nullable(),
          bio: z.string().nullable(),
          country: z.string().nullable(),
          avatarUrl: z.string().nullable(),
          memberSince: z.string().nullable(),
          archived: z.boolean(),
        }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("full_name, display_name, bio, country, avatar_url, created_at, archived_at")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          const link = await signMediaPaths(supabase, [data?.avatar_url]);
          return {
            id: userId,
            name: data?.full_name ?? data?.display_name ?? null,
            bio: data?.bio ?? null,
            country: data?.country ?? null,
            avatarUrl: link(data?.avatar_url),
            memberSince: data?.created_at ?? null,
            archived: !!data?.archived_at,
          };
        },
      }),
    ),
  },
});
