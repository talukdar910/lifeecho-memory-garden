import { requireOptionalNativeModule } from "expo";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppBrand } from "@/components/app-brand";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Text } from "@/components/ui/Text";
import { type ListLivingVideosOutput } from "@/lib/api.gen";
import { fitWithin, readable } from "@/lib/layout";
import { listLivingVideos } from "@/lib/sample-data";
import { symbolProps } from "@/lib/symbols";
import { alpha, radius, space, useThemeColors } from "@/lib/theme";

type Video = ListLivingVideosOutput["videos"][number];
type PlayerModule = typeof import("@/components/video-player");

// Installed copies of the app from before videos were added can't play them.
const FeedVideo =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo")
    ? (require("@/components/video-player") as PlayerModule).FeedVideo
    : null;

const BRAND_HEIGHT = 60;
const EDGE = 8;

// A video's shape, kept for the visit so a video scrolled back to opens at its size straight away.
const shapes = new Map<string, number>();

/** One video with its details directly below; the frame takes the video's own shape, as large as the screen allows. */
function Slide({ id, url, active, children }: { id: string; url: string; active: boolean; children: ReactNode }) {
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const [wordsHeight, setWordsHeight] = useState(0);
  const [ratio, setRatio] = useState<number | null>(shapes.get(id) ?? null);
  const onRatio = useCallback(
    (value: number) => {
      shapes.set(id, value);
      setRatio(value);
    },
    [id],
  );
  const size = room && wordsHeight > 0 ? fitWithin(room.width, room.height - wordsHeight - space.item, ratio) : null;
  return (
    <View
      style={{ ...readable, flex: 1, justifyContent: "center", gap: space.item }}
      onLayout={(event) => setRoom({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
    >
      <View
        testID="video-frame"
        style={[{ overflow: "hidden", borderRadius: radius.card }, size ? { ...size, alignSelf: "center" } : { flex: 1 }]}
        className="bg-card"
      >
        {/* Only the video on screen is loaded, so a long feed stays light. */}
        {FeedVideo && active ? <FeedVideo url={url} onRatio={onRatio} /> : null}
      </View>
      <View testID="video-details" onLayout={(event) => setWordsHeight(event.nativeEvent.layout.height)}>
        {children}
      </View>
    </View>
  );
}

const when = (iso: string) => {
  const date = new Date(iso);
  return `${date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} • ${date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
};

/** Living Videos, as on the website: one video fills the screen at a time, with its date, time, place, title and author below the picture, never over it. */
export default function VideosScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const [videos, setVideos] = useState<Video[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [height, setHeight] = useState(0);
  const [current, setCurrent] = useState(0);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    try {
      const result = await listLivingVideos();
      setVideos([...result.videos].sort((a, b) => b.date.localeCompare(a.date)));
      setStatus("ready");
      loaded.current = true;
    } catch {
      setStatus((now) => (now === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Signed video links last an hour; a return to the tab keeps what is playing.
      if (!loaded.current) void load();
    }, [load]),
  );

  const top = insets.top + BRAND_HEIGHT;

  return (
    <View className="flex-1 bg-background" onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="never"
        data={height > 0 ? videos : []}
        keyExtractor={(video) => video.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
        scrollEventThrottle={100}
        onScroll={(event) => {
          if (height > 0) setCurrent(Math.round(event.nativeEvent.contentOffset.y / height));
        }}
        refreshing={refreshing}
        progressViewOffset={top}
        onRefresh={async () => {
          setRefreshing(true);
          await load();
          setRefreshing(false);
        }}
        ListEmptyComponent={
          <View style={{ ...readable, paddingTop: top + space.inset, paddingHorizontal: space.margin, paddingBottom: clearance }}>
            {status === "loading" ? (
              <ListSkeleton rows={3} />
            ) : status === "error" ? (
              <ListMessage
                title="The videos didn't load"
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
              <ListMessage title="No videos shared yet" detail="Public video memories appear here." />
            )}
          </View>
        }
        renderItem={({ item, index }) => {
          const memorial = item.memorialNumber;
          const words = (
            <View style={{ paddingHorizontal: space.item, paddingBottom: space.inline }}>
              <View className="gap-inline">
                <View className="flex-row items-center gap-stack">
                  <SymbolView {...symbolProps("clock")} size={16} tintColor={colors.primary} />
                  <Text className="flex-1">{when(item.date)}</Text>
                </View>
                {item.location ? (
                  <View className="flex-row items-center gap-stack">
                    <SymbolView {...symbolProps("mappin")} size={16} tintColor={colors.primary} />
                    <Text className="flex-1">{item.location}</Text>
                  </View>
                ) : null}
              </View>
              <View className="mt-stack flex-row items-center gap-inset">
                <View className="flex-1">
                  <Text
                    face="regular"
                    accessibilityRole="header"
                    numberOfLines={2}
                    className="text-[24px] uppercase leading-[30px]"
                    style={{ letterSpacing: 0.6 }}
                  >
                    {item.title}
                  </Text>
                  <Text className="mt-inline opacity-85">{item.authorName}</Text>
                  {item.fictional ? (
                    <Text variant="caption" className="text-primary">
                      Fictional story
                    </Text>
                  ) : null}
                </View>
                {memorial ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Visit the memorial"
                    className="h-[56px] w-[56px] items-center justify-center rounded-full border-2 border-primary active:opacity-70"
                    onPress={() => router.push({ pathname: "/memorial/[number]", params: { number: String(memorial) } })}
                  >
                    <SymbolView {...symbolProps("building.columns")} size={24} tintColor={colors.primary} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
          return (
            <View style={{ height, paddingTop: top + EDGE, paddingBottom: clearance, paddingHorizontal: EDGE }}>
              <Slide id={item.id} url={item.videoUrl} active={index === current}>
                {words}
              </Slide>
            </View>
          );
        }}
      />
      <View
        style={{ position: "absolute", top: 0, left: 0, right: 0, paddingTop: insets.top, backgroundColor: alpha(colors.background, 0.9) }}
        className="border-b-hairline border-border"
      >
        <View style={{ ...readable, height: BRAND_HEIGHT, paddingHorizontal: space.margin }} className="justify-center">
          <AppBrand />
        </View>
      </View>
    </View>
  );
}
