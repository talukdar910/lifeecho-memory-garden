import { Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addMemoryComment, deleteMemoryComment, listMemoryComments, type ListMemoryCommentsOutput } from "@/lib/api.gen";
import { formatDate } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Comment = ListMemoryCommentsOutput["comments"][number];

export default function CommentsScreen() {
  const header = useHeaderOptions("Comments");
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { memoryId, title } = useLocalSearchParams<{ memoryId: string; title?: string }>();
  const [comments, setComments] = useState<Comment[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const load = useCallback(async () => {
    try {
      setComments((await listMemoryComments({ memoryId })).comments);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [memoryId]);

  useEffect(() => {
    void load();
  }, [load]);

  const post = async (body: string) => {
    const comment = await addMemoryComment({ memoryId, body });
    setComments((current) => [...current, comment]);
  };

  const send = async () => {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    setProblem("");
    try {
      await post(body);
      setDraft("");
    } catch {
      setProblem("Your comment wasn't posted. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (comment: Comment) => {
    setComments((current) => current.filter((c) => c.id !== comment.id));
    try {
      await deleteMemoryComment({ commentId: comment.id });
      toast.show({
        message: "Comment deleted",
        action: { label: "Undo", onPress: () => void post(comment.body).catch(() => toast.show({ message: "Your comment wasn't restored." })) },
      });
    } catch {
      setComments((current) => [...current, comment].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      toast.show({ message: "Your comment wasn't deleted. Try again." });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1 bg-background"
        data={comments}
        keyExtractor={(comment) => comment.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
        ListHeaderComponent={title ? <Text variant="subtitle">{title}</Text> : undefined}
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton rows={3} />
          ) : status === "error" ? (
            <ListMessage
              title="The comments didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : (
            <ListMessage title="No comments yet" detail="Be the first to leave a kind word." />
          )
        }
        renderItem={({ item }) => (
          <View className="flex-row gap-item">
            <Avatar url={item.authorAvatarUrl} name={item.authorName} size={36} />
            <View className="flex-1 gap-inline">
              <Text face="display" numberOfLines={1}>
                {item.authorName}
              </Text>
              <Text>{item.body}</Text>
              <Text variant="caption">{formatDate(item.createdAt)}</Text>
            </View>
            {item.mine ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete your comment"
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() => void remove(item)}
              >
                <SymbolView {...symbolProps("trash")} size={20} tintColor={colors.mutedForeground} />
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
          <View className="flex-row items-end gap-stack">
            <Input
              accessibilityLabel="Your comment"
              placeholder="Write a comment"
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={1000}
              className="max-h-[120px] flex-1"
            />
            <Button disabled={busy || !draft.trim()} onPress={() => void send()}>
              {busy ? "Posting…" : "Post"}
            </Button>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
