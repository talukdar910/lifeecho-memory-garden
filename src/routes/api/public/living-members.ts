import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { signMediaPaths } from "@/lib/media-links";

const LivingMember = z.object({
  id: z.uuid(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  publicCount: z.number(),
});

export const Route = createFileRoute("/api/public/living-members")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listLivingMembers",
        output: z.object({ members: z.array(LivingMember) }),
        handler: async ({ supabase }) => {
          const [lives, blocks] = await Promise.all([
            supabase.rpc("living_lives", { _limit: 30 }),
            supabase.from("member_blocks").select("blocked_id"),
          ]);
          if (lives.error) throw lives.error;
          if (blocks.error) throw blocks.error;
          const blocked = new Set(blocks.data.map((b) => b.blocked_id));
          const visible = (lives.data ?? []).filter((row) => !blocked.has(row.id));
          const link = await signMediaPaths(
            supabase,
            visible.map((row) => row.avatar_path),
          );
          return {
            members: visible.map((row) => ({
              id: row.id,
              name: row.full_name ?? "Member",
              avatarUrl: link(row.avatar_path),
              publicCount: Number(row.public_count ?? 0),
            })),
          };
        },
      }),
    ),
  },
});
