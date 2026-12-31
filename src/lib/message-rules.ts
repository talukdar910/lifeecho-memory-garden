/** Messaging rules, shared by the website, the phone app's operations and their tests. */
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_GROUP_NAME_LENGTH = 80;
/** A group holds its creator plus up to 49 others. */
export const MAX_GROUP_MEMBERS = 50;

export function validateMessage(body: string): string | null {
  const text = body.trim();
  if (!text) return "Write a message first.";
  if (text.length > MAX_MESSAGE_LENGTH) return `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`;
  return null;
}

/** `othersChosen` counts the members picked, not the person creating the chat. */
export function validateNewChat(othersChosen: number, groupName: string): string | null {
  if (othersChosen < 1) return "Choose at least one member.";
  if (othersChosen + 1 > MAX_GROUP_MEMBERS) return `A group can have up to ${MAX_GROUP_MEMBERS} members.`;
  if (isGroupChat(othersChosen)) {
    const name = groupName.trim();
    if (!name) return "Give the group a name.";
    if (name.length > MAX_GROUP_NAME_LENGTH) return `Group names can be up to ${MAX_GROUP_NAME_LENGTH} characters.`;
  }
  return null;
}

/** One other member is a private chat; two or more make a group. */
export function isGroupChat(othersChosen: number): boolean {
  return othersChosen >= 2;
}

export function conversationName(c: { isGroup: boolean; title: string | null; otherName: string | null }): string {
  if (c.isGroup) return c.title?.trim() || "Group chat";
  return c.otherName?.trim() || "Former member";
}

/** `currentMembers` counts everyone already in the group; `adding` counts the new people picked. */
export function validateAddMembers(currentMembers: number, adding: number): string | null {
  if (adding < 1) return "Choose at least one member.";
  if (currentMembers + adding > MAX_GROUP_MEMBERS) return `A group can have up to ${MAX_GROUP_MEMBERS} members.`;
  return null;
}

/**
 * Which chats deserve a new-message alert: those whose unread count grew since the last look, except the chat
 * that is open. The first look (`previous` null) alerts nothing, so old unread messages don't pop up on arrival.
 */
export function newMessageAlerts<T extends { id: string; unreadCount: number }>(
  previous: ReadonlyMap<string, number> | null,
  current: readonly T[],
  openConversationId: string | null,
): T[] {
  if (!previous) return [];
  return current.filter((c) => c.id !== openConversationId && c.unreadCount > (previous.get(c.id) ?? 0));
}

/** The one-line alert: who wrote, where, and the start of what they wrote. */
export function messageAlertText(c: { isGroup: boolean; name: string; senderName: string | null; body: string | null }): { title: string; body: string } {
  const text = (c.body ?? "").replace(/\s+/g, " ").trim();
  return {
    title: c.isGroup ? `${c.senderName?.trim() || "Someone"} in ${c.name}` : c.name,
    body: text.length > 90 ? `${text.slice(0, 89)}…` : text || "New message",
  };
}
