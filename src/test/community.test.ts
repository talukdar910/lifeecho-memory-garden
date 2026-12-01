import { describe, expect, it } from "vitest";
import { weaveTimeline, type FeedPost } from "@/lib/community";
import type { ArchiveEntry } from "@/lib/archive";

const post = (id: string) => ({ id }) as FeedPost;
const entry = (id: string) => ({ id }) as ArchiveEntry;

describe("weaveTimeline", () => {
  it("places a memorial after every third post, cycling through memorials", () => {
    const items = weaveTimeline(["1", "2", "3", "4", "5", "6"].map(post), [entry("a")]);
    expect(items.map((i) => i.type)).toEqual(["post", "post", "post", "memorial", "post", "post", "post", "memorial"]);
  });
  it("shows memorials alone when nobody has posted yet", () => {
    expect(weaveTimeline([], [entry("a"), entry("b")]).every((i) => i.type === "memorial")).toBe(true);
  });
});
