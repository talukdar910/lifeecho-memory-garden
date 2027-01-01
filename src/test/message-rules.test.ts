import { describe, expect, it } from "vitest";
import { conversationName, isGroupChat, messageAlertText, newMessageAlerts, validateAddMembers, validateAttachment, validateMessage, validateNewChat, voiceLength } from "@/lib/message-rules";

describe("messaging rules", () => {
  it("accepts messages of 1 to 2000 characters after trimming", () => {
    expect(validateMessage("   ")).not.toBeNull();
    expect(validateMessage("Hello")).toBeNull();
    expect(validateMessage("a".repeat(2000))).toBeNull();
    expect(validateMessage("a".repeat(2001))).not.toBeNull();
  });

  it("lets a photo or voice message go without text", () => {
    expect(validateMessage("", true)).toBeNull();
    expect(validateMessage("a".repeat(2001), true)).not.toBeNull();
  });

  it("accepts photos and voice messages of up to 10 MB only", () => {
    const mb = 1024 * 1024;
    expect(validateAttachment("image", { type: "image/jpeg", size: 10 * mb })).toBeNull();
    expect(validateAttachment("image", { type: "image/jpeg", size: 10 * mb + 1 })).not.toBeNull();
    expect(validateAttachment("image", { type: "video/mp4", size: mb })).not.toBeNull();
    expect(validateAttachment("audio", { type: "audio/webm", size: mb })).toBeNull();
    expect(validateAttachment("audio", { type: "image/png", size: mb })).not.toBeNull();
    expect(validateAttachment("audio", { type: "audio/webm", size: 0 })).not.toBeNull();
    expect(voiceLength(90)).toBe("1:30");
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

  it("lets a group grow to 50 members and no further", () => {
    expect(validateAddMembers(3, 0)).not.toBeNull();
    expect(validateAddMembers(3, 1)).toBeNull();
    expect(validateAddMembers(49, 1)).toBeNull();
    expect(validateAddMembers(49, 2)).not.toBeNull();
  });

  it("alerts for chats with more unread messages than before, never the open chat or the first look", () => {
    const now = [
      { id: "a", unreadCount: 2 },
      { id: "b", unreadCount: 1 },
      { id: "c", unreadCount: 1 },
      { id: "d", unreadCount: 0 },
    ];
    expect(newMessageAlerts(null, now, null)).toEqual([]);
    const before = new Map([["a", 1], ["b", 1], ["d", 3]]);
    expect(newMessageAlerts(before, now, null).map((c) => c.id)).toEqual(["a", "c"]);
    expect(newMessageAlerts(before, now, "a").map((c) => c.id)).toEqual(["c"]);
  });

  it("words an alert with the sender, the group and a short preview", () => {
    expect(messageAlertText({ isGroup: false, name: "Ana Ruiz", senderName: "Ana Ruiz", body: "Hello\nthere" })).toEqual({ title: "Ana Ruiz", body: "Hello there" });
    expect(messageAlertText({ isGroup: true, name: "Family", senderName: "Ben", body: "a".repeat(200) }).title).toBe("Ben in Family");
    expect(messageAlertText({ isGroup: true, name: "Family", senderName: "Ben", body: "a".repeat(200) }).body).toHaveLength(90);
  });
});
