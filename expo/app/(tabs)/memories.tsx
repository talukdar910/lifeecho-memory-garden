import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listMyMemories, type ListMyMemoriesOutput } from "@/lib/api.gen";
import { formatDate, PRIVACY_LABEL } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { radius, space } from "@/lib/theme";

type Memory = ListMyMemoriesOutput["memories"][number];

export default function MemoriesScreen() {
  const contentStyle = useTabContentStyle();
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
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={memories}
      keyExtractor={(memory) => memory.id}
      contentContainerStyle={{ ...contentStyle, gap: space.group }}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View className="gap-inset">
          <View className="gap-inline">
            <Text variant="title" accessibilityRole="header">
              My memories
            </Text>
            {status === "ready" && total > 0 ? (
              <Text variant="caption">{total === 1 ? "1 memory kept" : `${total} memories kept`}</Text>
            ) : null}
          </View>
          {status === "ready" && total > 0 ? <Button onPress={newMemory}>Write a memory</Button> : null}
        </View>
      }
      ListEmptyComponent={
        status === "loading" ? (
          <ListSkeleton />
        ) : status === "error" ? (
          <ListMessage
            title="Your memories didn't load"
            detail="Check your connection and try again."
            action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
          />
        ) : (
          <ListMessage
            title="Your first memory goes here"
            detail="Write down a moment worth keeping. Only you see it until you decide otherwise."
            action={{ label: "Write a memory", onPress: newMemory }}
          />
        )
      }
      renderItem={({ item }) => (
        <View className="gap-stack">
          <Text variant="caption">
            {[formatDate(item.memoryDate ?? item.createdAt), PRIVACY_LABEL[item.privacy] ?? "Other"].filter(Boolean).join(" · ")}
          </Text>
          <Text variant="subtitle">{item.title}</Text>
          {item.body ? <Text numberOfLines={6}>{item.body}</Text> : null}
          {item.kind === "photo" && item.mediaUrl ? (
            <Image
              source={{ uri: item.mediaUrl }}
              style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card }}
              contentFit="cover"
              transition={200}
              accessibilityLabel={item.title}
            />
          ) : null}
        </View>
      )}
    />
  );
}
