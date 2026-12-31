import { expect, test } from "bun:test";

import { messageAlertLine, newMessageAlerts } from "./message-alerts";

test("alerts for chats with more unread messages than before, never the open chat or the first look", () => {
  const now = [
    { id: "a", unreadCount: 2 },
    { id: "b", unreadCount: 1 },
    { id: "c", unreadCount: 1 },
  ];
  expect(newMessageAlerts(null, now, null)).toEqual([]);
  const before = new Map([["a", 1], ["b", 1]]);
  expect(newMessageAlerts(before, now, null).map((c) => c.id)).toEqual(["a", "c"]);
  expect(newMessageAlerts(before, now, "a").map((c) => c.id)).toEqual(["c"]);
});

test("words an alert with the sender, the group and a short preview", () => {
  expect(messageAlertLine({ isGroup: false, name: "Ana Ruiz", lastSenderName: "Ana Ruiz", lastMessage: "Hello\nthere" })).toBe("Ana Ruiz: Hello there");
  expect(messageAlertLine({ isGroup: true, name: "Family", lastSenderName: "Ben", lastMessage: "Hi" })).toBe("Ben in Family: Hi");
  expect(messageAlertLine({ isGroup: true, name: "Family", lastSenderName: "Ben", lastMessage: "a".repeat(200) })).toHaveLength(80);
});
