import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { ListMessage, ListSkeleton } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type ListLivingVideosOutput } from "@/lib/api.gen";
import { listLivingVideos } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { space } from "@/lib/theme";

type Video = ListLivingVideosOutput["videos"][number];

export default function VideosScreen() {
  const contentStyle = useTabContentStyle();
  const [videos, setVideos] = useState<Video[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    try {
      setVideos((await listLivingVideos()).videos);
      setStatus("ready");
      loaded.current = true;
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Signed video links last an hour; a return to the tab keeps what is playing.
      if (!loaded.current) void load();
    }, [load]),
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={videos}
      keyExtractor={(video) => video.id}
      contentContainerStyle={{ ...contentStyle, gap: space.group }}
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
      ListHeaderComponent={
        <View className="gap-inline">
          <Text variant="title" accessibilityRole="header">
            Living Videos
          </Text>
          <Text variant="caption">Moments on film, shared by members.</Text>
        </View>
      }
      ListEmptyComponent={
        status === "loading" ? (
          <ListSkeleton rows={3} />
        ) : status === "error" ? (
          <ListMessage
            title="The videos didn't load"
            detail="Check your connection and try again."
            action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
          />
        ) : (
          <ListMessage title="No videos shared yet" detail="Public video memories appear here." />
        )
      }
      renderItem={({ item }) => {
        const memorial = item.memorialNumber;
        return (
          <View className="gap-stack">
            <MemoryMedia kind="video" url={item.videoUrl} title={item.title} />
            <Text variant="subtitle">{item.title}</Text>
            <Text variant="caption">
              {[item.authorName, formatDate(item.date), item.fictional ? item.location : countryName(item.location)].filter(Boolean).join(" · ")}
            </Text>
            {item.fictional ? (
              <Text variant="caption" className="text-primary">
                Fictional story
              </Text>
            ) : null}
            {item.body ? <Text>{item.body}</Text> : null}
            {memorial ? (
              <Button
                variant="tinted"
                className="self-start"
                onPress={() => router.push({ pathname: "/memorial/[number]", params: { number: String(memorial) } })}
              >
                Visit the memorial
              </Button>
            ) : null}
          </View>
        );
      }}
    />
  );
}
