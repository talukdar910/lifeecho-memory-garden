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

export const MemoryComment = z.object({
  id: z.uuid(),
  authorId: z.uuid(),
  authorName: z.string(),
  authorAvatarUrl: z.string().nullable(),
  body: z.string(),
  createdAt: z.string(),
  mine: z.boolean(),
});

export const TimelineMemory = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  kind: z.string(),
  emotion: z.string().nullable(),
  mediaUrl: z.string().nullable(),
  memoryDate: z.string().nullable(),
  createdAt: z.string(),
  /** A remembrance shared by a visitor rather than one of the person's own memories. */
  contribution: z.boolean(),
});

export const LegacyContact = z.object({ id: z.uuid(), name: z.string().nullable(), email: z.string() });

export const MyProfile = z.object({
  id: z.uuid(),
  name: z.string().nullable(),
  bio: z.string().nullable(),
  country: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  memberSince: z.string().nullable(),
  archived: z.boolean(),
  dateOfBirth: z.string().nullable(),
  /** Registration details still to be given, in plain words. */
  missing: z.array(z.string()),
});

export const LivingVideo = z.object({
  id: z.string(),
  authorName: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  videoUrl: z.string(),
  date: z.string(),
  location: z.string().nullable(),
  /** An authored fictional story, always labelled as such. */
  fictional: z.boolean(),
  memorialNumber: z.number().nullable(),
});
