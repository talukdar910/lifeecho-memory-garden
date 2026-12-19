import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ArchiveProfile } from "@/lib/api-schemas/memory";
import { signMediaPaths } from "@/lib/media-links";

const PAGE_SIZE = 30;

export const Route = createFileRoute("/api/public/archive-profiles")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listArchiveProfiles",
        input: z.object({ afterNumber: z.number().int().optional() }),
        output: z.object({ profiles: z.array(ArchiveProfile), nextAfterNumber: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("archive_entries")
            .select("id, profile_number, full_name, country, date_of_birth, date_of_death, avatar_path")
            .eq("published", true)
            .gt("profile_number", input.afterNumber ?? 0)
            .order("profile_number", { ascending: true })
            .limit(PAGE_SIZE);
          if (error) throw error;
          const link = await signMediaPaths(supabase, data.map((row) => row.avatar_path));
          return {
            profiles: data.map((row) => ({
              id: row.id,
              profileNumber: row.profile_number,
              fullName: row.full_name,
              country: row.country,
              dateOfBirth: row.date_of_birth,
              dateOfDeath: row.date_of_death,
              avatarUrl: link(row.avatar_path),
            })),
            nextAfterNumber: data.length === PAGE_SIZE ? (data.at(-1)?.profile_number ?? null) : null,
          };
        },
      }),
    ),
  },
});
