import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ArchiveEntry } from "@/lib/archive";

export type FeedPost = Database["public"]["Functions"]["community_feed"]["Returns"][number];
export type LivingMember = Database["public"]["Functions"]["living_lives"]["Returns"][number];
export type TimelineItem =
  { type: "post"; key: string; post: FeedPost };

export const FEED_PAGE_SIZE = 12;

/** Older preview modules may still return mixed post/memorial items during a refresh. */
export function communityPosts(items: readonly unknown[]): FeedPost[] {
  return items.flatMap((item) => {
    if (!item || typeof item !== "object" || !("type" in item) || item.type !== "post"
      || !("post" in item) || !item.post || typeof item.post !== "object") return [];
    const post = item.post;
    if (!("id" in post) || typeof post.id !== "string"
      || !("owner_id" in post) || typeof post.owner_id !== "string") return [];
    return [post as FeedPost];
  });
}

/** Archive content never enters Community, even if a cached post remains after verification. */
export function weaveTimeline(posts: FeedPost[], memorials: ArchiveEntry[]): TimelineItem[] {
  const archived = new Set(memorials.map((entry) => entry.person_id));
  return posts.filter((post) => !archived.has(post.owner_id))
    .map((post) => ({ type: "post", key: `p-${post.id}`, post }));
}

export const communityFeedQuery = () =>
  infiniteQueryOptions({
    queryKey: ["community-feed"],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("community_feed", {
        _limit: FEED_PAGE_SIZE,
        ...(pageParam ? { _before: pageParam } : {}),
      });
      if (error) throw error;
      return data ?? [];
    },
    getNextPageParam: (rows) => (rows.length === FEED_PAGE_SIZE ? rows.at(-1)?.created_at : undefined),
    staleTime: 30_000,
  });

export const livingMembersQuery = () =>
  queryOptions({
    queryKey: ["living-lives"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("living_lives", { _limit: 30 });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
