import { requireOptionalNativeModule } from "expo";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Image } from "expo-image";

import { Avatar } from "@/components/avatar";
import { MemoryMedia } from "@/components/memory-media";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, leaveConversation, markConversationRead, sendConversationMessage, type ListConversationMessagesOutput } from "@/lib/api.gen";
import { listConversationMembers, listConversationMessages } from "@/lib/sample-data";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { canPickPhotos, pickPhoto, PhotoTooLargeError, uploadPhoto, uploadVoice, VoiceTooLargeError, type PickedPhoto } from "@/lib/media";
import { symbolProps } from "@/lib/symbols";
import { fonts, space, useThemeColors } from "@/lib/theme";
import { voiceLength } from "@/lib/voice-rules";

type RecorderModule = typeof import("@/components/voice-recorder");
type RecordedVoice = import("@/components/voice-recorder").RecordedVoice;

// Installed copies of the app from before voice recording was added don't carry the recorder.
const Recorder =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio")
    ? (require("@/components/voice-recorder") as RecorderModule).VoiceRecorder
    : null;

type Message = ListConversationMessagesOutput["messages"][number];

const REFRESH_MS = 4_000;

function timeLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Newest first, without repeats. */
function merge(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

export default function ChatScreen() {
  const { conversationId, name, group, otherMemberId } = useLocalSearchParams<{
    conversationId: string;
    name?: string;
    group?: string;
    otherMemberId?: string;
  }>();
  const isGroup = group === "1";
  const title = name || "Chat";
  const header = useHeaderOptions(title);
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [earlier, setEarlier] = useState<string | null>(null);
  const [memberNames, setMemberNames] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [voice, setVoice] = useState<RecordedVoice | null>(null);
  const [recording, setRecording] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const loadingEarlier = useRef(false);
  const firstLoad = useRef(true);
  const newestSeen = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const page = await listConversationMessages({ conversationId });
      setMessages((current) => merge(current, page.messages));
      if (firstLoad.current) {
        firstLoad.current = false;
        setEarlier(page.nextBefore);
      }
      setStatus("ready");
      const newest = page.messages[0]?.id ?? null;
      if (newest !== newestSeen.current || newest === null) {
        newestSeen.current = newest;
        void markConversationRead({ conversationId }).catch(() => undefined);
      }
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, [conversationId]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const timer = setInterval(() => void refresh(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [refresh]),
  );

  // On focus, so people added from the Add people screen show up on the way back.
  useFocusEffect(
    useCallback(() => {
      if (!isGroup) return;
      listConversationMembers({ id: conversationId })
        .then(({ members }) => setMemberNames(["You", ...members.filter((m) => !m.me).map((m) => m.name)].join(", ")))
        .catch(() => undefined);
    }, [conversationId, isGroup]),
  );

  const loadEarlier = async () => {
    if (!earlier || loadingEarlier.current) return;
    loadingEarlier.current = true;
    try {
      const page = await listConversationMessages({ conversationId, before: earlier });
      setMessages((current) => merge(current, page.messages));
      setEarlier(page.nextBefore);
    } catch {
      // Keeps what is shown; the next scroll to the top tries again.
    } finally {
      loadingEarlier.current = false;
    }
  };

  const choosePhoto = async () => {
    setProblem("");
    try {
      const picked = await pickPhoto();
      if (picked) {
        setPhoto(picked);
        setVoice(null);
      }
    } catch (error) {
      setProblem(error instanceof PhotoTooLargeError ? "Photos must be 10 MB or smaller." : "That photo couldn't be opened. Try another one.");
    }
  };

  const send = async () => {
    const body = draft.trim();
    if (!body && !photo && !voice) return;
    setBusy(true);
    setProblem("");
    try {
      const attachmentPath = voice
        ? await uploadVoice(voice.uri, conversationId)
        : photo
          ? await uploadPhoto(photo, "message", conversationId)
          : null;
      await sendConversationMessage({
        conversationId,
        body,
        ...(attachmentPath ? { attachmentPath, attachmentKind: voice ? ("audio" as const) : ("image" as const) } : {}),
      });
      setDraft("");
      setPhoto(null);
      setVoice(null);
      await refresh();
    } catch (error) {
      setProblem(
        error instanceof VoiceTooLargeError || (voice && error instanceof ApiError && error.status === 400)
          ? "Voice messages must be 10 MB or smaller."
          : error instanceof PhotoTooLargeError || (error instanceof ApiError && error.status === 400)
          ? "Photos must be 10 MB or smaller."
          : error instanceof ApiError && error.status === 403
            ? "This member can no longer receive messages."
            : "Your message wasn't sent. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      await leaveConversation({ id: conversationId });
      toast.show({ message: `You left ${title}` });
      router.back();
    } catch {
      setConfirmLeave(false);
      toast.show({ message: "You're still in the group. Try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <View className="border-b-hairline border-border bg-background">
        <View style={{ ...readable, paddingHorizontal: space.margin, paddingVertical: space.inline }}>
          <View className="flex-row items-center gap-item">
            <Text variant="caption" numberOfLines={1} className="flex-1">
              {isGroup ? memberNames || "Group chat" : "Private chat"}
            </Text>
            {!isGroup && otherMemberId ? (
              <Button variant="ghost" onPress={() => router.push({ pathname: "/report", params: { authorId: otherMemberId, authorName: title } })}>
                Block
              </Button>
            ) : null}
          </View>
          {isGroup ? (
            confirmLeave ? (
              <View className="flex-row justify-end gap-stack">
                <Button variant="destructive" disabled={busy} onPress={() => void leave()}>
                  Leave
                </Button>
                <Button variant="ghost" disabled={busy} onPress={() => setConfirmLeave(false)}>
                  Stay
                </Button>
              </View>
            ) : (
              <View className="flex-row justify-between gap-stack">
                <Button variant="ghost" onPress={() => router.push({ pathname: "/new-chat", params: { addTo: conversationId, groupTitle: title } })}>
                  Add people
                </Button>
                <Button variant="ghost" onPress={() => setConfirmLeave(true)}>
                  Leave group
                </Button>
              </View>
            )
          ) : null}
        </View>
      </View>
      <FlatList
        className="flex-1 bg-background"
        inverted={messages.length > 0}
        data={messages}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => void loadEarlier()}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.item }}
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton rows={3} />
          ) : status === "error" ? (
            <ListMessage
              title="This chat didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void refresh(); } }}
            />
          ) : (
            <ListMessage title="No messages yet" detail="Say hello." />
          )
        }
        renderItem={({ item }) => (
          <View className={item.mine ? "flex-row justify-end" : "flex-row items-start gap-stack"}>
            {!item.mine && isGroup ? <Avatar url={item.senderAvatarUrl} name={item.senderName} size={32} /> : null}
            <View className={`max-w-[78%] gap-1 ${item.mine ? "items-end" : "items-start"}`}>
              <View className="rounded-[8px] border border-primary bg-card px-4 py-2">
                {!item.mine && isGroup ? (
                  <Text variant="caption" className="text-primary" numberOfLines={1}>
                    {item.senderName}
                  </Text>
                ) : null}
                {item.attachmentKind === "image" && item.attachmentUrl ? (
                  <Image
                    source={{ uri: item.attachmentUrl, cacheKey: item.id }}
                    style={{ width: 220, height: 220, borderRadius: 4, marginVertical: 4 }}
                    contentFit="cover"
                    transition={200}
                    accessibilityLabel={`Photo from ${item.mine ? "you" : item.senderName}`}
                  />
                ) : item.attachmentKind === "audio" ? (
                  <View style={{ width: 220, marginVertical: 4 }}>
                    <MemoryMedia kind="audio" url={item.attachmentUrl} title={`from ${item.mine ? "you" : item.senderName}`} voiceMessage />
                  </View>
                ) : item.attachmentKind ? (
                  <Text variant="caption">Update Atternis Life to open this attachment.</Text>
                ) : null}
                {item.body ? <Text className="text-foreground">{item.body}</Text> : null}
              </View>
              <Text variant="caption">{timeLabel(item.createdAt)}</Text>
            </View>
            {!item.mine ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Report this message from ${item.senderName}`}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() =>
                  router.push({ pathname: "/report", params: { messageId: item.id, authorId: item.senderId, authorName: item.senderName } })
                }
              >
                <SymbolView {...symbolProps("flag")} size={18} tintColor={colors.primary} />
              </Pressable>
            ) : null}
          </View>
        )}
      />
      <View className="border-t-hairline border-border bg-background" style={{ paddingBottom: insets.bottom + space.stack, paddingTop: space.stack }}>
        <View style={{ ...readable, paddingHorizontal: space.margin, gap: space.stack }}>
          {problem ? (
            <Text className="text-destructive" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
          {photo ? (
            <View className="flex-row items-center gap-stack rounded-[8px] border border-primary bg-card p-2">
              <Image source={{ uri: photo.uri }} style={{ width: 64, height: 64, borderRadius: 4 }} contentFit="cover" accessibilityLabel="Photo to send" />
              <Text variant="caption" className="flex-1">
                Photo ready to send
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() => setPhoto(null)}
              >
                <SymbolView {...symbolProps("xmark")} size={20} tintColor={colors.primary} />
              </Pressable>
            </View>
          ) : null}
          {voice ? (
            <View className="flex-row items-center gap-stack rounded-[8px] border border-primary bg-card p-2 pl-4">
              <SymbolView {...symbolProps("waveform")} size={22} tintColor={colors.primary} />
              <Text className="flex-1 text-foreground">{`Voice message · ${voiceLength(voice.seconds)}`}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove voice message"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() => setVoice(null)}
              >
                <SymbolView {...symbolProps("xmark")} size={20} tintColor={colors.primary} />
              </Pressable>
            </View>
          ) : null}
          {recording && Recorder ? (
            <Recorder
              onDone={(recorded) => {
                setRecording(false);
                setVoice(recorded);
                setPhoto(null);
              }}
              onCancel={() => setRecording(false)}
              onProblem={(message) => {
                setRecording(false);
                setProblem(message);
              }}
            />
          ) : (
          <View className="flex-row items-end gap-stack rounded-[28px] border border-primary bg-card p-1 pl-4">
            <TextInput
              accessibilityLabel="Your message"
              placeholder="Type a message…"
              placeholderTextColor={colors.mutedForeground}
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={2000}
              className="max-h-[120px] min-h-[44px] flex-1 py-2 text-[17px] text-foreground"
              style={{ fontFamily: fonts.regular }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Record a voice message"
              disabled={busy}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
              onPress={() => {
                setProblem("");
                if (Recorder) setRecording(true);
                else setProblem("Update Atternis Life to record voice messages.");
              }}
            >
              <SymbolView {...symbolProps("mic")} size={22} tintColor={colors.primary} />
            </Pressable>
            {canPickPhotos ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Attach a photo"
                disabled={busy}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() => void choosePhoto()}
              >
                <SymbolView {...symbolProps("paperclip")} size={22} tintColor={colors.primary} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              accessibilityState={{ disabled: busy || (!draft.trim() && !photo && !voice) }}
              disabled={busy || (!draft.trim() && !photo && !voice)}
              className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80 ${busy || (!draft.trim() && !photo && !voice) ? "opacity-50" : ""}`}
              onPress={() => void send()}
            >
              <SymbolView {...symbolProps("arrow.up")} size={22} tintColor={colors.primaryForeground} />
            </Pressable>
          </View>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
