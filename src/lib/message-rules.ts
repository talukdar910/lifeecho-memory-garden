/** Messaging rules, shared by the website, the phone app's operations and their tests. */
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_GROUP_NAME_LENGTH = 80;
/** A group holds its creator plus up to 49 others. */
export const MAX_GROUP_MEMBERS = 50;

/** Largest photo or voice message a member can send in a chat (the database checks the same size). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
/** Voice messages stop recording at two minutes. */
export const MAX_VOICE_SECONDS = 120;
export type AttachmentKind = "image" | "audio";

/** A photo or voice message can be sent on its own; otherwise a message needs text. */
export function validateMessage(body: string, hasAttachment = false): string | null {
  const text = body.trim();
  if (!text && !hasAttachment) return "Write a message first.";
  if (text.length > MAX_MESSAGE_LENGTH) return `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`;
  return null;
}

/** Chat attachments are photos or voice messages of up to 10 MB. */
export function validateAttachment(kind: AttachmentKind, file: { type: string; size: number }): string | null {
  if (!file.type.startsWith(kind === "image" ? "image/" : "audio/")) {
    return kind === "image" ? "That file isn't a photo." : "That file isn't a voice message.";
  }
  if (file.size < 1) return "That file is empty.";
  if (file.size > MAX_ATTACHMENT_BYTES) return kind === "image" ? "Photos must be 10 MB or smaller." : "Voice messages must be 10 MB or smaller.";
  return null;
}

/** "0:07", "1:30". */
export function voiceLength(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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
