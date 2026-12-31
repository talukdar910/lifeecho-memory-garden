import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { SITE_URL } from "@/lib/site";

const BUCKET = "memories";
const HOUR = 60 * 60;

function isDirectUrl(path: string) {
  return /^https?:\/\//.test(path);
}

/**
 * The full web address of a file the website itself serves, such as a memorial portrait or a sample video.
 * Always the public site: preview addresses ask for a sign-in the phone cannot give.
 */
export function siteFileUrl(path: string): string {
  if (isDirectUrl(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Short-lived links to private media for the phone app, signed as the caller so storage rules apply.
 * Paths the caller may not view come back as null; files the website serves get its full address.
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
    else if (path.startsWith("/")) links.set(path, siteFileUrl(path));
    else stored.add(path);
  }
  if (stored.size) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls([...stored], HOUR);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
    }
  }
  return (path) => (path ? (links.get(path) ?? null) : null);
}
