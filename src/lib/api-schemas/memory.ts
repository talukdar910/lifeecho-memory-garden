import { z } from "zod/v4";

export const FeedPost = z.object({
  id: z.uuid(),
  authorId: z.uuid(),
  authorName: z.string(),
  authorCountry: z.string().nullable(),
  authorAvatarUrl: z.string().nullable(),
  title: z.string(),
  body: z.string().nullable(),
  kind: z.string(),
  emotion: z.string().nullable(),
  mediaUrl: z.string().nullable(),
  memoryDate: z.string().nullable(),
  createdAt: z.string(),
  likeCount: z.number(),
  commentCount: z.number(),
  likedByMe: z.boolean(),
});

export const MyMemory = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string().nullable(),
  kind: z.string(),
  emotion: z.string().nullable(),
  privacy: z.string(),
  mediaUrl: z.string().nullable(),
  memoryDate: z.string().nullable(),
  createdAt: z.string(),
});

export const ArchiveProfile = z.object({
  id: z.uuid(),
  profileNumber: z.number(),
  fullName: z.string(),
  country: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  dateOfDeath: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});
