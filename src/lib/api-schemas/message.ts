import { z } from "zod/v4";

export const Conversation = z.object({
  id: z.uuid(),
  isGroup: z.boolean(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  otherMemberId: z.uuid().nullable(),
  memberCount: z.number(),
  lastMessage: z.string().nullable(),
  lastMessageMine: z.boolean(),
  lastSenderName: z.string().nullable(),
  lastMessageAt: z.string(),
  unreadCount: z.number(),
});

export const ChatMessage = z.object({
  id: z.uuid(),
  senderId: z.uuid(),
  senderName: z.string(),
  senderAvatarUrl: z.string().nullable(),
  body: z.string(),
  // A photo or voice message sent with, or instead of, the text; the link lasts an hour.
  attachmentUrl: z.string().nullable(),
  attachmentKind: z.enum(["image", "audio"]).nullable(),
  createdAt: z.string(),
  mine: z.boolean(),
});

export const ChatMember = z.object({
  id: z.uuid(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  me: z.boolean(),
});

export const MessageableMember = z.object({
  id: z.uuid(),
  name: z.string(),
  country: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});
