// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface BlockMemberInput {
  memberId: string;
}
export interface BlockMemberOutput {
  ok: true | "__unknown__";
}
export function blockMember(input: BlockMemberInput): Promise<BlockMemberOutput> {
  return api.post<BlockMemberOutput>(`/api/public/member-blocks`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as BlockMemberOutput);
}

export interface CreateMemoryInput {
  title: string;
  body: string;
  privacy?: "private" | "legacy" | "public";
}
export interface CreateMemoryOutput {
  id: string;
  title: string;
  body: string | null;
  kind: string;
  emotion: string | null;
  privacy: string;
  mediaUrl: string | null;
  memoryDate: string | null;
  createdAt: string;
}
export function createMemory(input: CreateMemoryInput): Promise<CreateMemoryOutput> {
  return api.post<CreateMemoryOutput>(`/api/public/my-memories`, input);
}

export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
  keptLegacyMemories: number;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface GetMyProfileOutput {
  id: string;
  name: string | null;
  bio: string | null;
  country: string | null;
  avatarUrl: string | null;
  memberSince: string | null;
  archived: boolean;
}
export function getMyProfile(): Promise<GetMyProfileOutput> {
  return api.get<GetMyProfileOutput>(`/api/public/me`);
}

export interface ListArchiveProfilesInput {
  afterNumber?: number;
}
export interface ListArchiveProfilesOutput {
  profiles: {
    id: string;
    profileNumber: number;
    fullName: string;
    country: string | null;
    dateOfBirth: string | null;
    dateOfDeath: string | null;
    avatarUrl: string | null;
  }[];
  nextAfterNumber: number | null;
}
export function listArchiveProfiles(input: ListArchiveProfilesInput = {}): Promise<ListArchiveProfilesOutput> {
  return api.get<ListArchiveProfilesOutput>(`/api/public/archive-profiles` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListBlockedMembersOutput {
  members: {
    id: string;
    name: string;
  }[];
}
export function listBlockedMembers(): Promise<ListBlockedMembersOutput> {
  return api.get<ListBlockedMembersOutput>(`/api/public/member-blocks`);
}

export interface ListCommunityFeedInput {
  before?: string;
}
export interface ListCommunityFeedOutput {
  posts: {
    id: string;
    authorId: string;
    authorName: string;
    authorCountry: string | null;
    authorAvatarUrl: string | null;
    title: string;
    body: string | null;
    kind: string;
    emotion: string | null;
    mediaUrl: string | null;
    memoryDate: string | null;
    createdAt: string;
    likeCount: number;
    commentCount: number;
    likedByMe: boolean;
  }[];
  nextBefore: string | null;
}
export function listCommunityFeed(input: ListCommunityFeedInput = {}): Promise<ListCommunityFeedOutput> {
  return api.get<ListCommunityFeedOutput>(`/api/public/community-feed` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMyMemoriesInput {
  offset?: number;
}
export interface ListMyMemoriesOutput {
  memories: {
    id: string;
    title: string;
    body: string | null;
    kind: string;
    emotion: string | null;
    privacy: string;
    mediaUrl: string | null;
    memoryDate: string | null;
    createdAt: string;
  }[];
  total: number;
  nextOffset: number | null;
}
export function listMyMemories(input: ListMyMemoriesInput = {}): Promise<ListMyMemoriesOutput> {
  return api.get<ListMyMemoriesOutput>(`/api/public/my-memories` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ReportMemoryInput {
  memoryId: string;
  reason: string;
}
export interface ReportMemoryOutput {
  ok: true | "__unknown__";
}
export function reportMemory(input: ReportMemoryInput): Promise<ReportMemoryOutput> {
  return api.post<ReportMemoryOutput>(`/api/public/memory-reports`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ReportMemoryOutput);
}

export interface SetMemoryLikeInput {
  memoryId: string;
  liked: boolean;
}
export interface SetMemoryLikeOutput {
  liked: boolean;
}
export function setMemoryLike(input: SetMemoryLikeInput): Promise<SetMemoryLikeOutput> {
  return api.post<SetMemoryLikeOutput>(`/api/public/memory-likes`, input);
}

export interface UnblockMemberInput {
  memberId: string;
}
export interface UnblockMemberOutput {
  ok: true | "__unknown__";
}
export function unblockMember(input: UnblockMemberInput): Promise<UnblockMemberOutput> {
  return api.delete<UnblockMemberOutput>(`/api/public/member-blocks` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as UnblockMemberOutput);
}
