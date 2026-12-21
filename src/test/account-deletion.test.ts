import { describe, expect, it } from "vitest";
import { survivesAccountDeletion } from "@/lib/memory-rules";

describe("account deletion", () => {
  it("keeps memories marked Legacy for designated contacts", () => {
    expect(survivesAccountDeletion("legacy")).toBe(true);
  });
  it("removes Only me and Public memories", () => {
    expect(survivesAccountDeletion("private")).toBe(false);
    expect(survivesAccountDeletion("public")).toBe(false);
  });
});
