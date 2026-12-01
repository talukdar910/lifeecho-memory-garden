import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ArchiveEntry } from "@/lib/archive";

export type FeedPost = Database["public"]["Functions"]["community_feed"]["Returns"][number];
export type LivingMember = Database["public"]["Functions"]["living_lives"]["Returns"][number];
export type TimelineItem =
  | { type: "post"; key: string; post: FeedPost }
  | { type: "memorial"; key: string; entry: ArchiveEntry };

export const FEED_PAGE_SIZE = 12;
/** A memorial art card is woven in after every this many posts. */
export const MEMORIAL_EVERY = 3;

/** Interleave memorial cards among posts; when there are no posts, show memorials alone. */
export function weaveTimeline(posts: FeedPost[], memorials: ArchiveEntry[]): TimelineItem[] {
  const out: TimelineItem[] = [];
  let m = 0;
  posts.forEach((post, i) => {
    out.push({ type: "post", key: `p-${post.id}`, post });
    if ((i + 1) % MEMORIAL_EVERY === 0 && memorials.length) {
      const entry = memorials[m % memorials.length]!;
      out.push({ type: "memorial", key: `m-${entry.id}-${m}`, entry });
      m++;
    }
  });
  // Keep the scroll alive when few people have posted: show up to 6 memorials in total.
  memorials.slice(m, 6).forEach((entry) => out.push({ type: "memorial", key: `m-${entry.id}-end`, entry }));
  return out;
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
