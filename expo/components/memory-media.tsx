import { requireOptionalNativeModule } from "expo";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { radius, useThemeColors } from "@/lib/theme";

type PlayerModule = typeof import("./video-player");

// Installed copies of the app from before videos were added can't play them.
const Player =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo")
    ? (require("./video-player") as PlayerModule).VideoPlayer
    : null;

/** The photo, video or voice recording kept with a memory. */
export function MemoryMedia({ kind, url, title }: { kind: string; url: string | null; title: string }) {
  if (kind === "photo") {
    if (!url) return null;
    return (
      <Image
        source={{ uri: url }}
        style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card }}
        contentFit="cover"
        transition={200}
        accessibilityLabel={title}
      />
    );
  }
  if (kind !== "video" && kind !== "audio") return null;
  return <Playable audio={kind === "audio"} url={url} title={title} />;
}

function Playable({ audio, url, title }: { audio: boolean; url: string | null; title: string }) {
  const colors = useThemeColors();
  const [playing, setPlaying] = useState(false);
  const name = audio ? "voice memory" : "video";
  if (!url) return <Text variant="caption">{audio ? "Voice memory" : "Video memory"}</Text>;
  if (playing && Player) return <Player url={url} audio={audio} />;
  if (playing) return <Text variant="caption">{`Update Atternis Life to play this ${name}.`}</Text>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play ${name}: ${title}`}
      className="min-h-[64px] flex-row items-center justify-center gap-stack bg-card active:opacity-80"
      style={{ borderRadius: radius.card, aspectRatio: audio ? 4 : 16 / 9 }}
      onPress={() => setPlaying(true)}
    >
      <SymbolView {...symbolProps("play.circle")} size={audio ? 32 : 52} tintColor={colors.primary} />
      <Text className="text-primary">{audio ? "Play voice memory" : "Play video"}</Text>
    </Pressable>
  );
}
