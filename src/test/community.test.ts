import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  changeMemoryLike,
  communityFeedQuery,
  nextFeedPage,
  visibleFeedPosts,
  type FeedPost,
} from "@/lib/community";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: mocks }));

function post(id: string, kind = "story"): FeedPost {
  return {
    id,
    owner_id: "member-1",
    kind,
    title: "A life moment",
    body: "A shared memory",
    media_path: "",
    memory_date: "1990-01-01",
    emotion: "",
    created_at: "2026-12-01T00:00:00Z",
    author_name: "Member",
    author_avatar: "",
    author_country: "FR",
    like_count: 0,
    comment_count: 0,
    liked_by_me: false,
  };
}

describe("Community feed", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads the signed-in public community RPC immediately without a member-specific filter", async () => {
    mocks.rpc.mockResolvedValue({ data: [post("first")], error: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const result = await client.fetchInfiniteQuery(communityFeedQuery());
    expect(mocks.rpc).toHaveBeenCalledWith("community_feed", { _limit: 20 });
    expect(result.pages[0]?.[0]?.id).toBe("first");
    client.clear();
  });

  it("uses the oldest loaded publication date to request the next page", async () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({
      ...post(String(i)),
      created_at: `2026-11-${String(30 - i).padStart(2, "0")}T00:00:00Z`,
    }));
    expect(nextFeedPage(rows)).toBe("2026-11-11T00:00:00Z");
    expect(nextFeedPage(rows.slice(0, 19))).toBeUndefined();
    mocks.rpc.mockResolvedValue({ data: [], error: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await client.fetchInfiniteQuery({
      ...communityFeedQuery(),
      initialPageParam: "2026-11-11T00:00:00Z",
    });
    expect(mocks.rpc).toHaveBeenCalledWith("community_feed", {
      _limit: 20,
      _before: "2026-11-11T00:00:00Z",
    });
    client.clear();
  });

  it("keeps mixed formats and removes duplicate publications between pages", () => {
    const pages = [
      [post("a"), post("b", "photo")],
      [post("b", "photo"), post("c", "video"), post("d", "thought"), post("e", "audio")],
    ];
    expect(visibleFeedPosts(pages, "all").map((p) => p.id)).toEqual(["a", "b", "c", "d", "e"]);
    expect(visibleFeedPosts(pages, "stories").map((p) => p.id)).toEqual(["a", "d"]);
    expect(visibleFeedPosts(pages, "photo").map((p) => p.id)).toEqual(["b"]);
    expect(visibleFeedPosts(pages, "video").map((p) => p.id)).toEqual(["c"]);
  });

  it("propagates access errors instead of presenting them as an empty community", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("Access denied") });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await expect(client.fetchInfiniteQuery(communityFeedQuery())).rejects.toThrow("Access denied");
    client.clear();
  });

  it("adds the current member's reaction to the intended memory", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mocks.from.mockReturnValue({ insert });
    await changeMemoryLike("memory-a", "member-b", true);
    expect(mocks.from).toHaveBeenCalledWith("memory_likes");
    expect(insert).toHaveBeenCalledWith({ memory_id: "memory-a", user_id: "member-b" });
  });

  it("removes only the current member's reaction on the intended memory", async () => {
    const userEq = vi.fn().mockResolvedValue({ error: null });
    const memoryEq = vi.fn().mockReturnValue({ eq: userEq });
    const remove = vi.fn().mockReturnValue({ eq: memoryEq });
    mocks.from.mockReturnValue({ delete: remove });
    await changeMemoryLike("memory-a", "member-b", false);
    expect(memoryEq).toHaveBeenCalledWith("memory_id", "memory-a");
    expect(userEq).toHaveBeenCalledWith("user_id", "member-b");
  });
});
