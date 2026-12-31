import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MessageableMember } from "@/lib/api-schemas/message";
import { signMediaPaths } from "@/lib/media-links";

export const Route = createFileRoute("/api/public/messageable-members")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessageableMembers",
        input: z.object({ search: z.string().trim().max(80).optional() }),
        output: z.object({ members: z.array(MessageableMember) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("messageable_members", { _search: input.search ?? "", _limit: 30 });
          if (error) throw error;
          const rows = data ?? [];
          const link = await signMediaPaths(supabase, rows.map((row) => row.avatar_path));
          return {
            members: rows.map((row) => ({
              id: row.id,
              name: row.full_name ?? "Member",
              country: row.country ?? null,
              avatarUrl: link(row.avatar_path),
            })),
          };
        },
      }),
    ),
  },
});
