import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { ArchiveProfile, TimelineMemory } from "@/lib/api-schemas/memory";
import { signMediaPaths, siteFileUrl } from "@/lib/media-links";
import { sortMemoryTimeline } from "@/lib/memory-rules";
import { MEMORIAL_SAMPLE_VIDEOS } from "@/lib/sample-videos";

const MEMORY_LIMIT = 200;
const COLUMNS = "id, title, body, kind, emotion, media_path, memory_date, created_at";

export const Route = createFileRoute("/api/public/archive-profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getArchiveProfile",
        input: z.object({ profileNumber: z.number().int().positive() }),
        output: z.object({
          profile: ArchiveProfile.extend({ biography: z.string().nullable() }),
          memories: z.array(TimelineMemory),
          previousNumber: z.number().nullable(),
          nextNumber: z.number().nullable(),
        }),
        handler: async ({ input, supabase }) => {
          const { data: entry, error } = await supabase
            .from("archive_entries")
            .select("id, profile_number, person_id, full_name, country, date_of_birth, date_of_death, avatar_path, biography, is_demo")
            .eq("profile_number", input.profileNumber)
            .eq("published", true)
            .maybeSingle();
          if (error) throw error;
          if (!entry) throw apiError(404, "Memorial not found");

          // Row-level security decides which of the person's memories this reader may open.
          const [own, shared, previous, next] = await Promise.all([
            supabase
              .from("life_memories")
              .select(COLUMNS)
              .eq("owner_id", entry.person_id)
              .in("privacy", ["legacy", "public"])
              .eq("hidden", false)
              .limit(MEMORY_LIMIT),
            supabase.from("archive_memories").select(COLUMNS).eq("archive_entry_id", entry.id).limit(MEMORY_LIMIT),
            supabase
              .from("archive_entries")
              .select("profile_number")
              .eq("published", true)
              .lt("profile_number", entry.profile_number)
              .order("profile_number", { ascending: false })
              .limit(1),
            supabase
              .from("archive_entries")
              .select("profile_number")
              .eq("published", true)
              .gt("profile_number", entry.profile_number)
              .order("profile_number", { ascending: true })
              .limit(1),
          ]);
          if (own.error) throw own.error;
          if (shared.error) throw shared.error;

          const timeline = sortMemoryTimeline([
            ...own.data.map((row) => ({ ...row, contribution: false })),
            ...shared.data.map((row) => ({ ...row, contribution: true })),
          ]);
          const link = await signMediaPaths(supabase, [entry.avatar_path, ...timeline.map((row) => row.media_path)]);
          const samples = entry.is_demo
            ? MEMORIAL_SAMPLE_VIDEOS.map((video) => ({
                id: video.id,
                title: video.title,
                body: `${video.location} · ${video.body}`,
                kind: "video",
                emotion: null,
                mediaUrl: siteFileUrl(video.url),
                memoryDate: video.date,
                createdAt: `${video.date}T12:00:00Z`,
                contribution: false,
              }))
            : [];
          return {
            profile: {
              id: entry.id,
              profileNumber: entry.profile_number,
              fullName: entry.full_name,
              country: entry.country,
              dateOfBirth: entry.date_of_birth,
              dateOfDeath: entry.date_of_death,
              avatarUrl: link(entry.avatar_path),
              biography: entry.biography,
            },
            memories: [
              ...timeline.map((row) => ({
                id: row.id,
                title: row.title,
                body: row.body,
                kind: row.kind,
                emotion: row.emotion,
                mediaUrl: link(row.media_path),
                memoryDate: row.memory_date,
                createdAt: row.created_at,
                contribution: row.contribution,
              })),
              ...samples,
            ],
            previousNumber: previous.data?.[0]?.profile_number ?? null,
            nextNumber: next.data?.[0]?.profile_number ?? null,
          };
        },
      }),
    ),
  },
});
