import type { VideoPlayer } from "expo-video";

/**
 * Reports a video's shape (width / height) once it can be read. The shape comes from a drawn picture, because a
 * phone-shot video's track size ignores how the phone was held. Returns a function that stops the watch.
 */
export function watchVideoRatio(player: VideoPlayer, _url: string, onRatio: (ratio: number) => void): () => void {
  let live = true;
  const read = async () => {
    try {
      const [picture] = await player.generateThumbnailsAsync(0, { maxWidth: 96, maxHeight: 96 });
      if (live && picture && picture.width > 0 && picture.height > 0) onRatio(picture.width / picture.height);
    } catch {
      // The player keeps the whole space and shows the full picture inside it.
    }
  };
  if (player.status === "readyToPlay") {
    void read();
    return () => {
      live = false;
    };
  }
  const watch = player.addListener("statusChange", ({ status }) => {
    if (status !== "readyToPlay") return;
    watch.remove();
    void read();
  });
  return () => {
    live = false;
    watch.remove();
  };
}
