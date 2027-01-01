import { useEvent } from "expo";
import { SymbolView } from "expo-symbols";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { watchVideoRatio } from "@/lib/video-size";

import { radius, useThemeColors } from "@/lib/theme";

/** Plays a video or a voice memory with the phone's own controls; starts at once. */
export function VideoPlayer({ url, audio = false }: { url: string; audio?: boolean }) {
  const colors = useThemeColors();
  const player = useVideoPlayer(url, (created) => {
    created.play();
  });
  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      style={{ width: "100%", aspectRatio: audio ? 4 : 16 / 9, borderRadius: radius.card, backgroundColor: colors.card }}
    />
  );
}

/**
 * A video shown whole inside its frame, as in the website's Videos feed: it waits on its first picture, a tap anywhere
 * plays or pauses it, and it repeats. `onRatio` receives the video's shape so the frame can take it.
 */
export function FeedVideo({ url, onRatio }: { url: string; onRatio?: (ratio: number) => void }) {
  const colors = useThemeColors();
  const player = useVideoPlayer(url, (created) => {
    created.loop = true;
  });
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const toggle = () => (player.playing ? player.pause() : player.play());
  useEffect(() => (onRatio ? watchVideoRatio(player, url, onRatio) : undefined), [player, url, onRatio]);
  return (
    <>
      <VideoView player={player} nativeControls={false} contentFit="contain" style={StyleSheet.absoluteFill} />
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={toggle} />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 8, alignItems: "center" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause video" : "Play video"}
          className="h-[48px] w-[48px] items-center justify-center active:opacity-70"
          onPress={toggle}
        >
          <SymbolView {...symbolProps(isPlaying ? "pause" : "play")} size={30} tintColor={colors.primary} />
        </Pressable>
      </View>
    </>
  );
}
