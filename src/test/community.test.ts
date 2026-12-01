import { describe, expect, it } from "vitest";
import { weaveTimeline, type FeedPost } from "@/lib/community";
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
