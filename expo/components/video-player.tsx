import { useVideoPlayer, VideoView } from "expo-video";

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
