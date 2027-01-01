import { useEffect } from "react";
import { infiniteQueryOptions, queryOptions, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { notifyNewMessage } from "@/lib/message-push.functions";
import type { Database } from "@/integrations/supabase/types";
import type { AttachmentKind } from "@/lib/message-rules";

type Fn = Database["public"]["Functions"];
export type Conversation = Fn["conversation_list"]["Returns"][number];
export type ChatMessage = Fn["conversation_messages"]["Returns"][number];
export type ChatMember = Fn["conversation_member_list"]["Returns"][number];
export type MessageableMember = Fn["messageable_members"]["Returns"][number];

export const MESSAGE_PAGE_SIZE = 50;

export const conversationsQuery = () =>
  queryOptions({
    queryKey: ["conversations"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("conversation_list");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 15_000,
  });

export const conversationMessagesQuery = (conversationId: string) =>
  infiniteQueryOptions({
    queryKey: ["messages", conversationId],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc("conversation_messages", {
        _conversation: conversationId,
        _limit: MESSAGE_PAGE_SIZE,
        ...(pageParam ? { _before: pageParam } : {}),
      });
      if (error) throw error;
      return data ?? [];
    },
    // Pages arrive newest first; the next page is the one before the oldest message shown.
    getNextPageParam: (rows) => (rows.length === MESSAGE_PAGE_SIZE ? rows.at(-1)?.created_at : undefined),
  });

export const conversationMembersQuery = (conversationId: string) =>
  queryOptions({
    queryKey: ["conversation-members", conversationId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("conversation_member_list", { _conversation: conversationId });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

export const messageableMembersQuery = (search: string) =>
  queryOptions({
    queryKey: ["messageable-members", search],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("messageable_members", { _search: search, _limit: 30 });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

export async function startConversation(memberIds: string[], title: string | null) {
  const isGroup = memberIds.length >= 2;
  const { data, error } = await supabase.rpc("start_conversation", {
    _member_ids: memberIds,
    _is_group: isGroup,
    ...(isGroup && title ? { _title: title } : {}),
  });
  if (error) throw error;
  return data;
}

export interface OutgoingAttachment {
  kind: AttachmentKind;
  blob: Blob;
  contentType: string;
  extension: string;
}

/** Sends text, a photo or a voice message. The file goes to the sender's own folder for this chat first. */
export async function sendMessage(conversationId: string, body: string, attachment?: OutgoingAttachment) {
  let path: string | undefined;
  if (attachment) {
    const { data: auth } = await supabase.auth.getSession();
    const me = auth.session?.user.id;
    if (!me) throw new Error("Not signed in");
    path = `${me}/messages/${conversationId}/${crypto.randomUUID()}.${attachment.extension}`;
    const { error: uploadError } = await supabase.storage
      .from("memories")
      .upload(path, attachment.blob, { contentType: attachment.contentType });
    if (uploadError) throw uploadError;
  }
  const { data, error } = await supabase.rpc("send_message", {
    _conversation: conversationId,
    _body: body,
    ...(path && attachment ? { _attachment_path: path, _attachment_kind: attachment.kind } : {}),
  });
  if (error) {
    if (path) void supabase.storage.from("memories").remove([path]);
    throw error;
  }
  // Phone notifications for the others in the chat; the message is sent either way.
  void notifyNewMessage({ data: { messageId: data } }).catch(() => undefined);
}

export async function markConversationRead(conversationId: string) {
  const { error } = await supabase.rpc("mark_conversation_read", { _conversation: conversationId });
  if (error) throw error;
}

/** Adds people to a group; returns how many joined. */
export async function addConversationMembers(conversationId: string, memberIds: string[]) {
  const { data, error } = await supabase.rpc("add_conversation_members", { _conversation: conversationId, _member_ids: memberIds });
  if (error) throw error;
  return data;
}

export async function leaveConversation(conversationId: string) {
  const { error } = await supabase.rpc("leave_conversation", { _conversation: conversationId });
  if (error) throw error;
}

export async function reportMessage(messageId: string, reason: string) {
  const { error } = await supabase.rpc("report_message", { _message_id: messageId, _reason: reason });
  if (error) throw error;
}

export async function blockMember(memberId: string) {
  const { error } = await supabase
    .from("member_blocks")
    .upsert({ blocked_id: memberId }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true });
  if (error) throw error;
}

/**
 * Refreshes chats when a message arrives. With a conversation it follows that chat; without one it follows every chat
 * the member is in (row-level security limits what arrives).
 */
export function useMessagesRealtime(conversationId: string | null, enabled = true) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
        if (conversationId) void queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
      }, 150);
    };
    const channel = supabase
      .channel(`messages-${conversationId ?? "all"}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          ...(conversationId ? { filter: `conversation_id=eq.${conversationId}` } : {}),
        },
        refresh,
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, conversationId, enabled]);
}

export function unreadTotal(conversations: readonly Conversation[] | undefined): number {
  return (conversations ?? []).reduce((sum, c) => sum + Number(c.unread_count ?? 0), 0);
}
