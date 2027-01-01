import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ListConversationsOutput } from "@/lib/api.gen";
import { listConversations } from "@/lib/sample-data";
import { useNotificationPermission } from "@/lib/os/notifications";
import { prepareMessageChannel, pushSupported } from "@/lib/push";
import { setUnreadTotal } from "@/lib/unread";
import { useTabContentStyle } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Conversation = ListConversationsOutput["conversations"][number];

const REFRESH_MS = 15_000;

/** The time for today's messages, the day for older ones. */
function whenLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export default function MessagesScreen() {
  const contentStyle = useTabContentStyle();
  const colors = useThemeColors();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  const load = useCallback(async () => {
    try {
      const result = await listConversations();
      setConversations(result.conversations);
      setUnreadTotal(result.unreadTotal);
      setStatus("ready");
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="never"
      data={conversations}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ ...contentStyle, gap: space.stack }}
      ListHeaderComponent={
        <View className="gap-inset pb-stack">
          <Text variant="title" accessibilityRole="header">
            Messages
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New chat"
            onPress={() => router.push("/new-chat")}
            className="min-h-[48px] flex-row items-center justify-center gap-3 rounded-[6px] border border-primary bg-card px-4 py-3 active:bg-primary/15"
          >
            <SymbolView {...symbolProps("plus.bubble")} size={20} tintColor={colors.primary} />
            <Text
              className="text-[15px] leading-[20px] text-primary"
              style={{ letterSpacing: 2.4 }}
            >
              NEW CHAT
            </Text>
          </Pressable>
          {status === "ready" ? <NotificationsPrompt /> : null}
        </View>
      }
      ListEmptyComponent={
        status === "loading" ? (
          <ListSkeleton rows={4} />
        ) : status === "error" ? (
          <ListMessage
            title="Your messages didn't load"
            detail="Check your connection and try again."
            action={{
              label: "Try again",
              onPress: () => {
                setStatus("loading");
                void load();
              },
            }}
          />
        ) : (
          <ListMessage
            title="No chats yet"
            detail="Chats with other members appear here. Start one with New chat above."
          />
        )
      }
      renderItem={({ item }) => <ConversationRow conversation={item} />}
    />
  );
}

/** Asked here, where its use is plain: on the phone, a card offers notifications until the member decides. */
function NotificationsPrompt() {
  const { state, ask, openSettings } = useNotificationPermission();
  if (!pushSupported || (state !== "undetermined" && state !== "denied")) return null;
  const denied = state === "denied";
  return (
    <View className="gap-stack rounded-2xl border-hairline border-border bg-card p-[16px]">
      <Text face="display">Know when someone writes to you</Text>
      <Text className="text-muted-foreground">
        {denied
          ? "Notifications are turned off for Atternis Life. Turn them on in your phone's settings to hear about new messages."
          : "Get a notification when a new message arrives, even when the app is closed."}
      </Text>
      <Button
        variant="tinted"
        onPress={() =>
          denied
            ? void openSettings()
            : void prepareMessageChannel()
                .then(ask)
                .catch(() => undefined)
        }
      >
        {denied ? "Open settings" : "Turn on notifications"}
      </Button>
    </View>
  );
}

function ConversationRow({ conversation: c }: { conversation: Conversation }) {
  const colors = useThemeColors();
  const preview = c.lastMessage
    ? `${c.lastMessageMine ? "You: " : c.isGroup && c.lastSenderName ? `${c.lastSenderName}: ` : ""}${c.lastMessage}`
    : c.isGroup
      ? `${c.memberCount} members`
      : "No messages yet";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${c.name}${c.unreadCount ? `, ${c.unreadCount} unread` : ""}`}
      className="min-h-[64px] flex-row items-center gap-item active:opacity-70"
      onPress={() =>
        router.push({
          pathname: "/chat",
          params: {
            conversationId: c.id,
            name: c.name,
            group: c.isGroup ? "1" : "0",
            otherMemberId: c.otherMemberId ?? "",
          },
        })
      }
    >
      {c.isGroup ? (
        <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary">
          <SymbolView {...symbolProps("person.2")} size={22} tintColor={colors.primary} />
        </View>
      ) : (
        <Avatar url={c.avatarUrl} name={c.name} />
      )}
      <View className="flex-1">
        <Text face="display" numberOfLines={1}>
          {c.name}
        </Text>
        <Text
          numberOfLines={1}
          className={c.unreadCount ? "text-foreground" : "text-muted-foreground"}
        >
          {preview}
        </Text>
      </View>
      <View className="items-end gap-inline">
        {c.lastMessage ? <Text variant="caption">{whenLabel(c.lastMessageAt)}</Text> : null}
        {c.unreadCount ? (
          <View className="min-w-[24px] items-center rounded-full bg-primary px-[6px]">
            <Text variant="caption" className="text-primary-foreground">
              {c.unreadCount > 99 ? "99+" : String(c.unreadCount)}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
