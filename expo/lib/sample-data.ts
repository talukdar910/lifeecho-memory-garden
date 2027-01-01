// Made-up members and memories for store screenshots. A link with ?lovable-sample-data=1 turns the
// mode on and ?lovable-sample-data=0 turns it off; it lives in memory only, so a restart clears it.
// While on, the screens below read these records instead of the database and the signed-in account.
// Writes and every screen opened without the link are untouched.
import { useGlobalSearchParams } from "expo-router";
import { useSyncExternalStore } from "react";

import * as real from "./api.gen";

let on = false;
const listeners = new Set<() => void>();

export function isSampleData(): boolean {
  return on;
}

function setSampleData(value: boolean): void {
  if (on === value) return;
  on = value;
  // After the current render, so screens that follow the mode re-render safely.
  queueMicrotask(() => listeners.forEach((listener) => listener()));
}

export function useSampleData(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isSampleData,
    isSampleData,
  );
}

/** Called by the root layout on every render, before any screen below it reads data. */
export function useSampleDataLink(): void {
  const value = useGlobalSearchParams()["lovable-sample-data"];
  const flag = Array.isArray(value) ? value[0] : value;
  if (flag === "1") setSampleData(true);
  else if (flag === "0") setSampleData(false);
}

// Pictures made for these records, served by the website.
const FILES = "https://atternislife.com/__l5e/assets-v1";
const picture = {
  garden: `${FILES}/94fa90d1-ca4b-4052-9348-7a1e0d92a06e/garden.webp`,
  letters: `${FILES}/34429c44-868a-4bf1-9c67-c29366600edd/letters.webp`,
  coast: `${FILES}/714d5cd4-b868-421d-acae-1b8b3d567301/coast.webp`,
  elena: `${FILES}/74d89d84-a0a3-4f4c-9d9d-d9c36f9182e4/p1.webp`,
  marco: `${FILES}/60621f81-5b63-462c-8322-10e85994afa5/p2.webp`,
  amara: `${FILES}/828c2da8-f63c-42c7-bb45-d91e827a9804/p3.webp`,
  arthur: `${FILES}/818e848f-3ea8-4f26-a147-c1bdc604d8ec/p4.webp`,
};

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;

const me = { id: "sample-elena", name: "Elena Marlowe" };
const marco = { id: "sample-marco", name: "Marco Bellini" };
const amara = { id: "sample-amara", name: "Amara Okoye" };
const family = "sample-chat-family";
const direct = "sample-chat-amara";

const feed = (): real.ListCommunityFeedOutput => ({
  posts: [
    {
      id: "sample-post-1",
      authorId: marco.id,
      authorName: marco.name,
      authorCountry: "IT",
      authorAvatarUrl: picture.marco,
      title: "Nonna's garden, one more summer",
      body: "She taught me to tie the tomato vines with strips of old cloth. I still do it her way, and the bench is exactly where she left it.",
      kind: "photo",
      emotion: "gratitude",
      mediaUrl: picture.garden,
      memoryDate: null,
      createdAt: ago(3 * HOUR),
      likeCount: 48,
      commentCount: 12,
      likedByMe: true,
    },
    {
      id: "sample-post-2",
      authorId: amara.id,
      authorName: amara.name,
      authorCountry: "NG",
      authorAvatarUrl: picture.amara,
      title: "The path we walked every Sunday",
      body: "My father never said much on these walks. He would point at the lighthouse and we would both understand.",
      kind: "photo",
      emotion: "love",
      mediaUrl: picture.coast,
      memoryDate: null,
      createdAt: ago(DAY + 2 * HOUR),
      likeCount: 31,
      commentCount: 7,
      likedByMe: false,
    },
  ],
  nextBefore: null,
});

const conversations = (): real.ListConversationsOutput => ({
  conversations: [
    {
      id: family,
      isGroup: true,
      name: "Marlowe family",
      avatarUrl: null,
      otherMemberId: null,
      memberCount: 4,
      lastMessage: "I found Grandpa's letters from 1962. Scanning them tonight.",
      lastMessageMine: false,
      lastSenderName: marco.name,
      lastMessageAt: ago(6),
      unreadCount: 2,
    },
    {
      id: direct,
      isGroup: false,
      name: amara.name,
      avatarUrl: picture.amara,
      otherMemberId: amara.id,
      memberCount: 2,
      lastMessage: "Your memory about the lighthouse made my day.",
      lastMessageMine: true,
      lastSenderName: me.name,
      lastMessageAt: ago(2 * HOUR),
      unreadCount: 0,
    },
    {
      id: "sample-chat-marco",
      isGroup: false,
      name: marco.name,
      avatarUrl: picture.marco,
      otherMemberId: marco.id,
      memberCount: 2,
      lastMessage: "See you at the reunion in June.",
      lastMessageMine: false,
      lastSenderName: marco.name,
      lastMessageAt: ago(2 * DAY),
      unreadCount: 0,
    },
    {
      id: "sample-chat-class",
      isGroup: true,
      name: "Class of 1984",
      avatarUrl: null,
      otherMemberId: null,
      memberCount: 9,
      lastMessage: "Who still has the yearbook photo?",
      lastMessageMine: false,
      lastSenderName: "Tomas Lindqvist",
      lastMessageAt: ago(4 * DAY),
      unreadCount: 0,
    },
  ],
  unreadTotal: 2,
});

type Message = real.ListConversationMessagesOutput["messages"][number];
const message = (id: string, sender: { id: string; name: string }, avatar: string | null, body: string, minutes: number): Message => ({
  id,
  senderId: sender.id,
  senderName: sender.name,
  senderAvatarUrl: avatar,
  body,
  attachmentUrl: null,
  attachmentKind: null,
  createdAt: ago(minutes),
  mine: sender.id === me.id,
});

// Newest first, as the chat screen expects.
const messages = (conversationId: string): real.ListConversationMessagesOutput => ({
  messages:
    conversationId === family
      ? [
          message("sample-m6", marco, picture.marco, "I found Grandpa's letters from 1962. Scanning them tonight.", 6),
          message("sample-m5", amara, picture.amara, "Please do. I would love to read them with Mum.", 9),
          message("sample-m4", me, picture.elena, "I added the garden photo to his memorial this morning.", 21),
          message("sample-m3", marco, picture.marco, "It looks just the way I remember it.", 34),
          message("sample-m2", amara, picture.amara, "Shall we each write one memory for his birthday?", 58),
          message("sample-m1", me, picture.elena, "Yes. One memory each, and we read them together on Sunday.", 61),
        ]
      : [
          message("sample-d3", me, picture.elena, "Your memory about the lighthouse made my day.", 2 * HOUR),
          message("sample-d2", amara, picture.amara, "Thank you for reading it. It took me a year to write.", 2 * HOUR + 12),
          message("sample-d1", me, picture.elena, "It was worth every day of waiting.", 2 * HOUR + 20),
        ],
  nextBefore: null,
});

const members = (): real.ListConversationMembersOutput => ({
  members: [
    { id: me.id, name: me.name, avatarUrl: picture.elena, me: true },
    { id: marco.id, name: marco.name, avatarUrl: picture.marco, me: false },
    { id: amara.id, name: amara.name, avatarUrl: picture.amara, me: false },
    { id: "sample-jonas", name: "Jonas Marlowe", avatarUrl: null, me: false },
  ],
});

const myMemories = (): real.ListMyMemoriesOutput => ({
  memories: [
    {
      id: "sample-mine-1",
      title: "Letters my mother kept",
      body: "Forty years of letters, tied with the same piece of string. I read one each evening with a cup of her tea.",
      kind: "photo",
      emotion: "love",
      privacy: "legacy",
      mediaUrl: picture.letters,
      memoryDate: "2024-03-14",
      createdAt: ago(2 * DAY),
    },
    {
      id: "sample-mine-2",
      title: "The day I learned to sail",
      body: "Wind from the west, my brother laughing at the tiller, and salt on everything we owned.",
      kind: "story",
      emotion: "joy",
      privacy: "public",
      mediaUrl: null,
      memoryDate: "1989-07-02",
      createdAt: ago(9 * DAY),
    },
    {
      id: "sample-mine-3",
      title: "What I want my grandchildren to know",
      body: "Be patient with people. Most of them are carrying something you cannot see.",
      kind: "thought",
      emotion: "hope",
      privacy: "private",
      mediaUrl: null,
      memoryDate: null,
      createdAt: ago(20 * DAY),
    },
  ],
  total: 3,
  nextOffset: null,
});

const archive = [
  { id: "sample-arc-1", profileNumber: 1, fullName: "Arthur Penhallow", country: "GB", dateOfBirth: "1938-04-12", dateOfDeath: "2023-11-03", avatarUrl: picture.arthur },
  { id: "sample-arc-2", profileNumber: 2, fullName: "Ingrid Solberg", country: "NO", dateOfBirth: "1945-09-30", dateOfDeath: "2022-02-17", avatarUrl: null },
  { id: "sample-arc-3", profileNumber: 3, fullName: "Rafael Montoya", country: "MX", dateOfBirth: "1951-01-08", dateOfDeath: "2024-06-21", avatarUrl: null },
  { id: "sample-arc-4", profileNumber: 4, fullName: "Mei-Lin Zhao", country: "SG", dateOfBirth: "1960-12-25", dateOfDeath: "2021-08-09", avatarUrl: null },
  { id: "sample-arc-5", profileNumber: 5, fullName: "Kwame Adjei", country: "GH", dateOfBirth: "1942-05-19", dateOfDeath: "2020-10-30", avatarUrl: null },
  { id: "sample-arc-6", profileNumber: 6, fullName: "Helena Novak", country: "CZ", dateOfBirth: "1936-03-02", dateOfDeath: "2019-12-14", avatarUrl: null },
];

const memorial = (profileNumber: number): real.GetArchiveProfileOutput => {
  const profile = archive.find((entry) => entry.profileNumber === profileNumber) ?? archive[0]!;
  return {
    profile: {
      ...profile,
      biography:
        "A lighthouse keeper's son, a teacher for forty years, and the person who wrote to everyone he loved. His family keeps his memories here.",
    },
    memories: [
      {
        id: "sample-mem-1",
        title: "The lighthouse at dawn",
        body: "He walked this path every morning before school, and said the sea taught him patience.",
        kind: "photo",
        emotion: "peace",
        mediaUrl: picture.coast,
        memoryDate: "1956-06-01",
        createdAt: ago(40 * DAY),
        contribution: false,
      },
      {
        id: "sample-mem-2",
        title: "Letters to his students",
        body: "Every pupil who left his class received a handwritten letter. Many still have theirs.",
        kind: "photo",
        emotion: "gratitude",
        mediaUrl: picture.letters,
        memoryDate: "1984-07-15",
        createdAt: ago(38 * DAY),
        contribution: true,
      },
    ],
    previousNumber: profile.profileNumber > 1 ? profile.profileNumber - 1 : null,
    nextNumber: profile.profileNumber < archive.length ? profile.profileNumber + 1 : null,
  };
};

const profile = (): real.GetMyProfileOutput => ({
  id: me.id,
  name: me.name,
  bio: "Retired teacher, keeper of the family stories. Writing them down so they outlast me.",
  country: "IE",
  avatarUrl: picture.elena,
  memberSince: ago(420 * DAY),
  archived: false,
  dateOfBirth: "1961-02-11",
  missing: [],
});

// The reads the screenshot screens use: made-up records while the mode is on, the real operation otherwise.
export const listCommunityFeed: typeof real.listCommunityFeed = (input) => (on ? Promise.resolve(feed()) : real.listCommunityFeed(input));
export const listConversations: typeof real.listConversations = () => (on ? Promise.resolve(conversations()) : real.listConversations());
export const listConversationMessages: typeof real.listConversationMessages = (input) =>
  on ? Promise.resolve(messages(input.conversationId)) : real.listConversationMessages(input);
export const listConversationMembers: typeof real.listConversationMembers = (input) =>
  on ? Promise.resolve(members()) : real.listConversationMembers(input);
export const listMyMemories: typeof real.listMyMemories = (input) => (on ? Promise.resolve(myMemories()) : real.listMyMemories(input));
export const listArchiveProfiles: typeof real.listArchiveProfiles = (input) =>
  on ? Promise.resolve({ profiles: archive, nextAfterNumber: null }) : real.listArchiveProfiles(input);
export const getArchiveProfile: typeof real.getArchiveProfile = (input) =>
  on ? Promise.resolve(memorial(input.profileNumber)) : real.getArchiveProfile(input);
export const listLegacyContacts: typeof real.listLegacyContacts = () =>
  on
    ? Promise.resolve({
        contacts: [
          { id: "sample-contact-1", name: "Nora Marlowe", email: "nora.marlowe@example.com" },
          { id: "sample-contact-2", name: "Daniel Marlowe", email: "daniel.marlowe@example.com" },
        ],
      })
    : real.listLegacyContacts();
export const getMyProfile: typeof real.getMyProfile = () => (on ? Promise.resolve(profile()) : real.getMyProfile());
export const listLivingVideos: typeof real.listLivingVideos = () =>
  on
    ? Promise.resolve({
        videos: [
          {
            id: "sample-video-1",
            authorName: amara.name,
            title: "A candle for Grandma's birthday",
            body: null,
            videoUrl: `${FILES}/9276a325-84fb-4133-b235-faa4a6e6ac40/sample-candlelight.mp4`,
            date: ago(3 * DAY),
            location: "CA",
            fictional: false,
            memorialNumber: null,
          },
          {
            id: "sample-video-2",
            authorName: marco.name,
            title: "The chapel of my childhood",
            body: null,
            videoUrl: `${FILES}/461a8875-dee1-48bb-8012-6b84a30828ae/sample-chapel.mp4`,
            date: ago(5 * DAY),
            location: "IT",
            fictional: false,
            memorialNumber: null,
          },
        ],
      })
    : real.listLivingVideos();
export const listLivingMembers: typeof real.listLivingMembers = () =>
  on
    ? Promise.resolve({
        members: [
          { id: marco.id, name: marco.name, avatarUrl: picture.marco, publicCount: 9 },
          { id: amara.id, name: amara.name, avatarUrl: picture.amara, publicCount: 14 },
          { id: me.id, name: me.name, avatarUrl: picture.elena, publicCount: 6 },
          { id: "sample-jonas", name: "Jonas Marlowe", avatarUrl: null, publicCount: 1 },
        ],
      })
    : real.listLivingMembers();
