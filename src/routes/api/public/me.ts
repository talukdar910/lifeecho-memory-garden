import type { SupabaseClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { MyProfile } from "@/lib/api-schemas/memory";
import { COUNTRY_CODES } from "@/lib/locales";
import { signMediaPaths } from "@/lib/media-links";
import { missingProfileFields, validateBirthDate } from "@/lib/memory-rules";

async function readProfile(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, display_name, bio, country, avatar_url, created_at, archived_at, date_of_birth")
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
    dateOfBirth: data?.date_of_birth ?? null,
    missing: missingProfileFields(data),
  };
}

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMyProfile",
        output: MyProfile,
        handler: async ({ supabase, userId }) => readProfile(supabase, userId),
      }),
      apiPatch({
        name: "updateMyProfile",
        input: z.object({
          name: z.string().trim().min(1).max(120).optional(),
          bio: z.string().trim().max(1000).optional(),
          country: z.string().optional(),
          dateOfBirth: z.string().optional(),
          /** A path from createMediaUpload with purpose "avatar". */
          avatarPath: z.string().optional(),
        }),
        output: MyProfile,
        handler: async ({ input, supabase, userId }) => {
          if (input.country !== undefined && !COUNTRY_CODES.includes(input.country)) throw apiError(400, "Please choose your country.");
          if (input.dateOfBirth !== undefined) {
            const problem = validateBirthDate(input.dateOfBirth);
            if (problem) throw apiError(400, problem);
          }
          if (input.avatarPath !== undefined && !input.avatarPath.startsWith(`${userId}/avatar/`)) {
            throw apiError(400, "That picture can't be used.");
          }
          const changes = withoutUndefined({
            full_name: input.name,
            display_name: input.name,
            bio: input.bio === undefined ? undefined : input.bio || null,
            country: input.country,
            date_of_birth: input.dateOfBirth,
            avatar_url: input.avatarPath,
          });
          if (Object.keys(changes).length) {
            const { error } = await supabase.from("profiles").update(changes).eq("id", userId);
            if (error) throw error;
          }
          return readProfile(supabase, userId);
        },
      }),
    ),
  },
});
