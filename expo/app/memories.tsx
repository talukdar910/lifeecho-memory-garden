import { router, Stack, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListMessage, ListSkeleton } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ListMyMemoriesOutput } from "@/lib/api.gen";
import { listMyMemories } from "@/lib/sample-data";
import { formatDate, PRIVACY_LABEL } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Memory = ListMyMemoriesOutput["memories"][number];

export default function MemoriesScreen() {
  const header = useHeaderOptions("My memories");
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [next, setNext] = useState<number | null>(null);
  const loadingMore = useRef(false);

  const load = useCallback(async () => {
    try {
      const page = await listMyMemories();
      setMemories(page.memories);
      setTotal(page.total);
      setNext(page.nextOffset);
      setStatus("ready");
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const loadMore = async () => {
    if (next === null || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await listMyMemories({ offset: next });
      setMemories((current) => {
        const seen = new Set(current.map((m) => m.id));
        return [...current, ...page.memories.filter((m) => !seen.has(m.id))];
      });
      setNext(page.nextOffset);
    } catch {
      // Keeps what is shown; the next scroll to the end tries again.
    } finally {
      loadingMore.current = false;
    }
  };

  const newMemory = () => router.push("/new-memory");

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        data={memories}
        keyExtractor={(memory) => memory.id}
        contentContainerStyle={{
          ...readable,
          padding: space.margin,
          paddingBottom: insets.bottom + space.group,
          gap: space.group,
        }}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={
          <View className="gap-inset">
            {status === "ready" && total > 0 ? (
              <Text variant="caption">
                {total === 1 ? "1 memory kept" : `${total} memories kept`}
              </Text>
            ) : null}
            {status === "ready" && total > 0 ? (
              <Button onPress={newMemory}>Add a memory</Button>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton />
          ) : status === "error" ? (
            <ListMessage
              title="Your memories didn't load"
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
              title="Your first memory goes here"
              detail="Write down a moment or add a photo worth keeping. Only you see it until you decide otherwise."
              action={{ label: "Add a memory", onPress: newMemory }}
            />
          )
        }
        renderItem={({ item }) => (
          <View className="gap-stack">
            <View className="flex-row items-center gap-item">
              <Text variant="caption" className="flex-1">
                {[
                  formatDate(item.memoryDate ?? item.createdAt),
                  PRIVACY_LABEL[item.privacy] ?? "Other",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Change or delete ${item.title}`}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
                onPress={() =>
                  router.push({
                    pathname: "/edit-memory",
                    params: { id: item.id, title: item.title, privacy: item.privacy },
                  })
                }
              >
                <SymbolView
                  {...symbolProps("ellipsis")}
                  size={22}
                  tintColor={colors.mutedForeground}
                />
              </Pressable>
            </View>
            <Text variant="subtitle">{item.title}</Text>
            {item.body ? <Text numberOfLines={6}>{item.body}</Text> : null}
            <MemoryMedia kind={item.kind} url={item.mediaUrl} title={item.title} />
          </View>
        )}
      />
    </View>
  );
}
