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

export interface AddConversationMembersInput {
  id: string;
  /**
   * @minItems 1
   * @maxItems 49
   */
  memberIds: string[];
}
export interface AddConversationMembersOutput {
  added: number;
}
export function addConversationMembers(input: AddConversationMembersInput): Promise<AddConversationMembersOutput> {
  const { id, ...rest } = input;
  return api.post<AddConversationMembersOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}`, rest);
}

export interface AddLegacyContactInput {
  email: string;
  name?: string;
}
export interface AddLegacyContactOutput {
  id: string;
  name: string | null;
  email: string;
}
export function addLegacyContact(input: AddLegacyContactInput): Promise<AddLegacyContactOutput> {
  return api.post<AddLegacyContactOutput>(`/api/public/legacy-contacts`, input);
}

export interface AddMemoryCommentInput {
  memoryId: string;
  body: string;
}
export interface AddMemoryCommentOutput {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  body: string;
  createdAt: string;
  mine: boolean;
}
export function addMemoryComment(input: AddMemoryCommentInput): Promise<AddMemoryCommentOutput> {
  return api.post<AddMemoryCommentOutput>(`/api/public/memory-comments`, input);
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

export interface CreateMediaUploadInput {
  purpose: "memory" | "avatar" | "message";
  extension: string;
  conversationId?: string;
}
export interface CreateMediaUploadOutput {
  path: string;
  token: string;
}
export function createMediaUpload(input: CreateMediaUploadInput): Promise<CreateMediaUploadOutput> {
  return api.post<CreateMediaUploadOutput>(`/api/public/media-uploads`, input);
}

export interface CreateMemoryInput {
  title: string;
  body?: string;
  privacy?: "private" | "legacy" | "public";
  kind?: "story" | "experience" | "thought" | "photo" | "video" | "audio";
  mediaPath?: string;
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

export interface DeleteMemoryCommentInput {
  commentId: string;
}
export interface DeleteMemoryCommentOutput {
  ok: true | "__unknown__";
}
export function deleteMemoryComment(input: DeleteMemoryCommentInput): Promise<DeleteMemoryCommentOutput> {
  return api.delete<DeleteMemoryCommentOutput>(`/api/public/memory-comments` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteMemoryCommentOutput);
}

export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
  keptLegacyMemories: number;
}
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface DeleteMyMemoryInput {
  id: string;
}
export interface DeleteMyMemoryOutput {
  ok: true | "__unknown__";
}
export function deleteMyMemory(input: DeleteMyMemoryInput): Promise<DeleteMyMemoryOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteMyMemoryOutput>(`/api/public/my-memories/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteMyMemoryOutput);
}

export interface GetAppLinksOutput {
  websiteUrl: string;
  privacyUrl: string;
  resetPasswordUrl: string;
}
export function getAppLinks(): Promise<GetAppLinksOutput> {
  return api.get<GetAppLinksOutput>(`/api/public/app-links`);
}

export interface GetArchiveProfileInput {
  profileNumber: number;
}
export interface GetArchiveProfileOutput {
  profile: {
    id: string;
    profileNumber: number;
    fullName: string;
    country: string | null;
    dateOfBirth: string | null;
    dateOfDeath: string | null;
    avatarUrl: string | null;
    biography: string | null;
  };
  memories: {
    id: string;
    title: string;
    body: string | null;
    kind: string;
    emotion: string | null;
    mediaUrl: string | null;
    memoryDate: string | null;
    createdAt: string;
    contribution: boolean;
  }[];
  previousNumber: number | null;
  nextNumber: number | null;
}
export function getArchiveProfile(input: GetArchiveProfileInput): Promise<GetArchiveProfileOutput> {
  return api.get<GetArchiveProfileOutput>(`/api/public/archive-profile` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetMyProfileOutput {
  id: string;
  name: string | null;
  bio: string | null;
  country: string | null;
  avatarUrl: string | null;
  memberSince: string | null;
  archived: boolean;
  dateOfBirth: string | null;
  missing: string[];
}
export function getMyProfile(): Promise<GetMyProfileOutput> {
  return api.get<GetMyProfileOutput>(`/api/public/me`);
}

export interface LeaveConversationInput {
  id: string;
}
export interface LeaveConversationOutput {
  ok: true | "__unknown__";
}
export function leaveConversation(input: LeaveConversationInput): Promise<LeaveConversationOutput> {
  const { id, ...rest } = input;
  return api.delete<LeaveConversationOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as LeaveConversationOutput);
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

export interface ListConversationMembersInput {
  id: string;
}
export interface ListConversationMembersOutput {
  members: {
    id: string;
    name: string;
    avatarUrl: string | null;
    me: boolean;
  }[];
}
export function listConversationMembers(input: ListConversationMembersInput): Promise<ListConversationMembersOutput> {
  const { id, ...rest } = input;
  return api.get<ListConversationMembersOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListConversationMessagesInput {
  conversationId: string;
  before?: string;
}
export interface ListConversationMessagesOutput {
  messages: {
    id: string;
    senderId: string;
    senderName: string;
    senderAvatarUrl: string | null;
    body: string;
    attachmentUrl: string | null;
    attachmentKind: ("image" | "audio" | "__unknown__") | null;
    createdAt: string;
    mine: boolean;
  }[];
  nextBefore: string | null;
}
export function listConversationMessages(input: ListConversationMessagesInput): Promise<ListConversationMessagesOutput> {
  return api.get<ListConversationMessagesOutput>(`/api/public/conversation-messages` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"messages":{"items":{"props":{"attachmentKind":{"anyOf":{"string":{"enum":["image","audio"]}}}}}}}}) as ListConversationMessagesOutput);
}

export interface ListConversationsOutput {
  conversations: {
    id: string;
    isGroup: boolean;
    name: string;
    avatarUrl: string | null;
    otherMemberId: string | null;
    memberCount: number;
    lastMessage: string | null;
    lastMessageMine: boolean;
    lastSenderName: string | null;
    lastMessageAt: string;
    unreadCount: number;
  }[];
  unreadTotal: number;
}
export function listConversations(): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/conversations`);
}

export interface ListLegacyContactsOutput {
  contacts: {
    id: string;
    name: string | null;
    email: string;
  }[];
}
export function listLegacyContacts(): Promise<ListLegacyContactsOutput> {
  return api.get<ListLegacyContactsOutput>(`/api/public/legacy-contacts`);
}

export interface ListLivingMembersOutput {
  members: {
    id: string;
    name: string;
    avatarUrl: string | null;
    publicCount: number;
  }[];
}
export function listLivingMembers(): Promise<ListLivingMembersOutput> {
  return api.get<ListLivingMembersOutput>(`/api/public/living-members`);
}

export interface ListLivingVideosOutput {
  videos: {
    id: string;
    authorName: string;
    title: string;
    body: string | null;
    videoUrl: string;
    date: string;
    location: string | null;
    fictional: boolean;
    memorialNumber: number | null;
  }[];
}
export function listLivingVideos(): Promise<ListLivingVideosOutput> {
  return api.get<ListLivingVideosOutput>(`/api/public/living-videos`);
}

export interface ListMemoryCommentsInput {
  memoryId: string;
}
export interface ListMemoryCommentsOutput {
  comments: {
    id: string;
    authorId: string;
    authorName: string;
    authorAvatarUrl: string | null;
    body: string;
    createdAt: string;
    mine: boolean;
  }[];
}
export function listMemoryComments(input: ListMemoryCommentsInput): Promise<ListMemoryCommentsOutput> {
  return api.get<ListMemoryCommentsOutput>(`/api/public/memory-comments` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListMessageableMembersInput {
  search?: string;
}
export interface ListMessageableMembersOutput {
  members: {
    id: string;
    name: string;
    country: string | null;
    avatarUrl: string | null;
  }[];
}
export function listMessageableMembers(input: ListMessageableMembersInput = {}): Promise<ListMessageableMembersOutput> {
  return api.get<ListMessageableMembersOutput>(`/api/public/messageable-members` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface MarkConversationReadInput {
  conversationId: string;
}
export interface MarkConversationReadOutput {
  ok: true | "__unknown__";
}
export function markConversationRead(input: MarkConversationReadInput): Promise<MarkConversationReadOutput> {
  return api.post<MarkConversationReadOutput>(`/api/public/conversation-read`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as MarkConversationReadOutput);
}

export interface RegisterPushDeviceInput {
  token: string;
  platform: "android";
}
export interface RegisterPushDeviceOutput {
  ok: true | "__unknown__";
}
export function registerPushDevice(input: RegisterPushDeviceInput): Promise<RegisterPushDeviceOutput> {
  return api.post<RegisterPushDeviceOutput>(`/api/public/push-devices`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RegisterPushDeviceOutput);
}

export interface RemoveLegacyContactInput {
  id: string;
}
export interface RemoveLegacyContactOutput {
  ok: true | "__unknown__";
}
export function removeLegacyContact(input: RemoveLegacyContactInput): Promise<RemoveLegacyContactOutput> {
  return api.delete<RemoveLegacyContactOutput>(`/api/public/legacy-contacts` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RemoveLegacyContactOutput);
}

export interface RemovePushDeviceInput {
  token: string;
}
export interface RemovePushDeviceOutput {
  ok: true | "__unknown__";
}
export function removePushDevice(input: RemovePushDeviceInput): Promise<RemovePushDeviceOutput> {
  return api.delete<RemovePushDeviceOutput>(`/api/public/push-devices` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RemovePushDeviceOutput);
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

export interface ReportMessageInput {
  messageId: string;
  reason: string;
}
export interface ReportMessageOutput {
  ok: true | "__unknown__";
}
export function reportMessage(input: ReportMessageInput): Promise<ReportMessageOutput> {
  return api.post<ReportMessageOutput>(`/api/public/message-reports`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ReportMessageOutput);
}

export interface SendConversationMessageInput {
  conversationId: string;
  body: string;
  attachmentPath?: string;
  attachmentKind?: "image" | "audio";
}
export interface SendConversationMessageOutput {
  messageId: string;
}
export function sendConversationMessage(input: SendConversationMessageInput): Promise<SendConversationMessageOutput> {
  return api.post<SendConversationMessageOutput>(`/api/public/conversation-messages`, input);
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

export interface StartConversationInput {
  /**
   * @minItems 1
   * @maxItems 49
   */
  memberIds: string[];
  groupName?: string;
}
export interface StartConversationOutput {
  conversationId: string;
}
export function startConversation(input: StartConversationInput): Promise<StartConversationOutput> {
  return api.post<StartConversationOutput>(`/api/public/conversations`, input);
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

export interface UpdateMyMemoryInput {
  id: string;
  privacy: "private" | "legacy" | "public";
}
export interface UpdateMyMemoryOutput {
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
export function updateMyMemory(input: UpdateMyMemoryInput): Promise<UpdateMyMemoryOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateMyMemoryOutput>(`/api/public/my-memories/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateMyProfileInput {
  name?: string;
  bio?: string;
  country?: string;
  dateOfBirth?: string;
  avatarPath?: string;
}
export interface UpdateMyProfileOutput {
  id: string;
  name: string | null;
  bio: string | null;
  country: string | null;
  avatarUrl: string | null;
  memberSince: string | null;
  archived: boolean;
  dateOfBirth: string | null;
  missing: string[];
}
export function updateMyProfile(input: UpdateMyProfileInput = {}): Promise<UpdateMyProfileOutput> {
  return api.patch<UpdateMyProfileOutput>(`/api/public/me`, input);
}
