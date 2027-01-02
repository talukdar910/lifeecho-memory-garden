import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { fileExtension, missingProfileFields } from "./memory-rules";
import { localSession } from "./session-guard";

export type Profile = Tables<"profiles">;
export type LifeMemory = Tables<"life_memories">;
export type ArchiveEntry = Tables<"archive_entries">;
export type ArchiveMemory = Tables<"archive_memories">;

export const archiveMemoriesQuery = (entryId: string) =>
  queryOptions({
    queryKey: ["archive-contributions", entryId],
    queryFn: async () => {
      const { data, error } = await supabase.from("archive_memories").select("*").eq("archive_entry_id", entryId);
      if (error) throw error;
      return data;
    },
  });

export const MEDIA_BUCKET = "memories";
export const PROOF_BUCKET = "verification";

export async function requireUserId(): Promise<string> {
  // The member area confirms the session once; here the stored one is enough, and RLS decides access.
  const session = await localSession();
  if (!session) throw new Error("Please sign in again.");
  return session.user.id;
}

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async () => {
      const user = (await localSession())?.user;
      if (!user) throw new Error("Please sign in again.");
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return { profile: data, email: user.email ?? "", createdAt: user.created_at, userId: user.id };
    },
  });

export const isAdminQuery = () =>
  queryOptions({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const user = (await localSession())?.user;
      if (!user) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      return data === true;
    },
  });

export const myMemoriesQuery = () =>
  queryOptions({
    queryKey: ["my-memories"],
    queryFn: async () => {
      const uid = await requireUserId();
      const { data, error } = await supabase
        .from("life_memories")
        .select("*")
        .eq("owner_id", uid)
        .order("memory_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const archiveListQuery = () =>
  queryOptions({
    queryKey: ["archive"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("archive_entries")
        .select("*")
        .eq("published", true)
        .order("profile_number", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

export const archiveEntryQuery = (profileNumber: number) =>
  queryOptions({
    queryKey: ["archive", profileNumber],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("archive_entries")
        .select("*")
        .eq("profile_number", profileNumber)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const legacyMemoriesQuery = (personId: string) =>
  queryOptions({
    queryKey: ["legacy-memories", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("life_memories")
        .select("*")
        .eq("owner_id", personId)
        .in("privacy", ["legacy", "public"])
        .eq("hidden", false)
        .order("memory_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

/** Uploads into the member's own folder and returns the storage path. */
export async function uploadFile(file: File, folder: string, bucket = MEDIA_BUCKET): Promise<string> {
  const uid = await requireUserId();
  const path = `${uid}/${folder}/${crypto.randomUUID()}.${fileExtension(file.name)}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  return path;
}

export async function removeMedia(paths: (string | null | undefined)[]) {
  const clean = paths.filter((p): p is string => !!p && !isDirectUrl(p));
  if (clean.length) await supabase.storage.from(MEDIA_BUCKET).remove(clean);
}

function isDirectUrl(p: string) {
  return /^https?:\/\//.test(p) || p.startsWith("/");
}

/** Short-lived links to private media. Web links and bundled demo images pass through unchanged. */
export function useMediaUrls(paths: (string | null | undefined)[], bucket = MEDIA_BUCKET) {
  const unique = Array.from(new Set(paths.filter((p): p is string => !!p))).sort();
  const storagePaths = unique.filter((p) => !isDirectUrl(p));
  return useQuery({
    queryKey: ["media-urls", bucket, unique],
    enabled: unique.length > 0,
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      const map: Record<string, string> = {};
      unique.filter(isDirectUrl).forEach((p) => (map[p] = p));
      if (storagePaths.length) {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrls(storagePaths, 60 * 60);
        if (error) throw error;
        data.forEach((d) => {
          if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
        });
      }
      return map;
    },
  });
}

export const myDeathReportsQuery = () =>
  queryOptions({
    queryKey: ["my-death-reports"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_death_reports");
      if (error) throw error;
      return data ?? [];
    },
  });

/** Admins only (RLS): every passing report, newest first. */
export const allDeathReportsQuery = () =>
  queryOptions({
    queryKey: ["admin-death-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("death_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

/** Members finish registration (incl. a profile picture) before using the app. */
export async function ensureCompleteProfile(queryClient: QueryClient) {
  const me = await queryClient.ensureQueryData(profileQuery());
  if (missingProfileFields(me.profile).length > 0) throw redirect({ to: "/profile", search: { setup: true } });
  return me;
}

export const legacyContactsQuery = () =>
  queryOptions({
    queryKey: ["legacy-contacts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("legacy_contacts")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
