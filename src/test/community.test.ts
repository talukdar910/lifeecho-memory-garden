import { describe, expect, it } from "vitest";
import { communityPosts, weaveTimeline, type FeedPost } from "@/lib/community";
import type { ArchiveEntry } from "@/lib/archive";
import { FICTIONAL_LIVES } from "@/lib/fictional-lives";

const post = (id: string) => ({ id, owner_id: id }) as FeedPost;
const entry = (id: string) => ({ id, person_id: id }) as ArchiveEntry;

describe("weaveTimeline", () => {
  it("excludes deceased members' cached posts from Community", () => {
    const items = weaveTimeline([post("living"), post("deceased")], [entry("deceased")]);
    expect(items.map((item) => item.post.owner_id)).toEqual(["living"]);
  });
  it("never inserts memorial content into an empty Community feed", () => {
    expect(weaveTimeline([], [entry("a"), entry("b")])).toEqual([]);
  });
  it("includes fictional stories in English, French and Japanese", () => {
    expect([...new Set(FICTIONAL_LIVES.map((life) => life.language))].sort()).toEqual(["en", "fr", "ja"]);
  });
});

describe("communityPosts", () => {
  it("keeps posts and discards memorial items from the previous timeline format", () => {
    const living = post("living");
    expect(communityPosts([
      { type: "post", key: "p-living", post: living },
      { type: "memorial", key: "m-deceased", entry: entry("deceased") },
    ])).toEqual([living]);
  });
  it("ignores missing posts without removing the next valid post", () => {
    const living = post("living");
    expect(communityPosts([null, undefined, { type: "post" }, { type: "post", post: null },
      { type: "post", post: {} }, { type: "post", post: living }])).toEqual([living]);
  });
});
