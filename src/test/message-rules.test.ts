import { describe, expect, it } from "vitest";
import { conversationName, isGroupChat, validateMessage, validateNewChat } from "@/lib/message-rules";

describe("messaging rules", () => {
  it("accepts messages of 1 to 2000 characters after trimming", () => {
    expect(validateMessage("   ")).not.toBeNull();
    expect(validateMessage("Hello")).toBeNull();
    expect(validateMessage("a".repeat(2000))).toBeNull();
    expect(validateMessage("a".repeat(2001))).not.toBeNull();
  });

  it("makes a private chat with one member and a named group with two or more", () => {
    expect(isGroupChat(1)).toBe(false);
    expect(isGroupChat(2)).toBe(true);
    expect(validateNewChat(0, "")).not.toBeNull();
    expect(validateNewChat(1, "")).toBeNull();
    expect(validateNewChat(2, "  ")).not.toBeNull();
    expect(validateNewChat(2, "Family")).toBeNull();
    expect(validateNewChat(2, "a".repeat(81))).not.toBeNull();
  });

  it("limits a group to 50 members including its creator", () => {
    expect(validateNewChat(49, "Family")).toBeNull();
    expect(validateNewChat(50, "Family")).not.toBeNull();
  });

  it("names a chat after the group or the other member", () => {
    expect(conversationName({ isGroup: true, title: "Family", otherName: null })).toBe("Family");
    expect(conversationName({ isGroup: false, title: null, otherName: "Ana Ruiz" })).toBe("Ana Ruiz");
    expect(conversationName({ isGroup: false, title: null, otherName: null })).toBe("Former member");
  });
});
