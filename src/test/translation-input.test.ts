import { describe, expect, it } from "vitest";
import { translationInput } from "@/lib/translation-input";

const id = "a0e48fe7-0d58-4d04-96b7-ce24d8df5309";
describe("translation sources", () => {
  it("preserves existing life-memory calls and supports Bengali readers", () => {
    expect(translationInput({ memoryId: id, language: "bn" })).toEqual({ memoryId: id, language: "bn", source: "life" });
  });
  it("routes memorial contributions to their own source", () => {
    expect(translationInput({ memoryId: id, language: "fr", source: "archive" }).source).toBe("archive");
  });
  it("only permits known authored fictional stories", () => {
    expect(translationInput({ memoryId: "haruka", language: "en", source: "fictional" }).source).toBe("fictional");
    expect(() => translationInput({ memoryId: "invented", language: "en", source: "fictional" })).toThrow("Invalid memory");
  });
  it("rejects fictional IDs as member memories", () => {
    expect(() => translationInput({ memoryId: "haruka", language: "en" })).toThrow("Invalid memory");
  });
  it("rejects unsupported languages", () => {
    expect(() => translationInput({ memoryId: id, language: "invalid" })).toThrow("Unsupported language");
  });
});