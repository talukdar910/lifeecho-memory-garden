import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

const BUCKET = "memories";
const HOUR = 60 * 60;

function isDirectUrl(path: string) {
  return /^https?:\/\//.test(path);
}

/**
 * Short-lived links to private media for the phone app, signed as the caller so storage rules apply.
 * Paths the caller may not view, and site-relative demo paths, come back as null.
 */
export async function signMediaPaths(
  supabase: SupabaseClient<Database>,
  paths: (string | null | undefined)[],
): Promise<(path: string | null | undefined) => string | null> {
  const links = new Map<string, string>();
  const stored = new Set<string>();
  for (const path of paths) {
    if (!path) continue;
    if (isDirectUrl(path)) links.set(path, path);
    else if (!path.startsWith("/")) stored.add(path);
  }
  if (stored.size) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls([...stored], HOUR);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
    }
  }
  return (path) => (path ? (links.get(path) ?? null) : null);
}
