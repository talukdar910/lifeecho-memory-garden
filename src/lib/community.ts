import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type FeedPost = Database["public"]["Functions"]["community_feed"]["Returns"][number];
export type FeedFilter = "all" | "stories" | "photo" | "video";
export const FEED_PAGE_SIZE = 20;

export function nextFeedPage(rows: FeedPost[]): string | undefined {
  return rows.length === FEED_PAGE_SIZE ? rows.at(-1)?.created_at : undefined;
}

export function visibleFeedPosts(pages: FeedPost[][], filter: FeedFilter): FeedPost[] {
  const unique = new Map(pages.flat().map((post) => [post.id, post]));
  return [...unique.values()].filter(
    (post) =>
      filter === "all" ||
      (filter === "stories"
        ? ["story", "thought", "experience"].includes(post.kind)
        : post.kind === filter),
  );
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
    getNextPageParam: nextFeedPage,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

export const communityMembersQuery = () =>
  queryOptions({
    queryKey: ["living-lives"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("living_lives", { _limit: 60 });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

export const memoryCommentsQuery = (id: string) =>
  queryOptions({
    queryKey: ["memory-comments", id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("memory_comment_list", { _memory: id });
      if (error) throw error;
      return data ?? [];
    },
  });

export async function changeMemoryLike(memoryId: string, userId: string, liked: boolean) {
  const result = liked
    ? await supabase.from("memory_likes").insert({ memory_id: memoryId, user_id: userId })
    : await supabase.from("memory_likes").delete().eq("memory_id", memoryId).eq("user_id", userId);
  if (result.error) throw result.error;
}
