/** New-message alert rules; the website keeps the same ones in its message rules. */

/**
 * Which chats deserve an alert: those whose unread count grew since the last look, except the open chat.
 * The first look (`previous` null) alerts nothing, so old unread messages don't pop up on arrival.
 */
export function newMessageAlerts<T extends { id: string; unreadCount: number }>(
  previous: ReadonlyMap<string, number> | null,
  current: readonly T[],
  openConversationId: string | null,
): T[] {
  if (!previous) return [];
  return current.filter((c) => c.id !== openConversationId && c.unreadCount > (previous.get(c.id) ?? 0));
}

/** One short line: who wrote, where, and the start of what they wrote. */
export function messageAlertLine(c: { isGroup: boolean; name: string; lastSenderName: string | null; lastMessage: string | null }): string {
  const text = (c.lastMessage ?? "").replace(/\s+/g, " ").trim() || "New message";
  const from = c.isGroup ? `${c.lastSenderName?.trim() || "Someone"} in ${c.name}` : c.name;
  const line = `${from}: ${text}`;
  return line.length > 80 ? `${line.slice(0, 79)}…` : line;
}
