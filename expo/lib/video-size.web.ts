import type { VideoPlayer } from "expo-video";

/** Reports a video's shape (width / height) once its details have loaded. Returns a function that stops the watch. */
export function watchVideoRatio(_player: VideoPlayer, url: string, onRatio: (ratio: number) => void): () => void {
  const probe = document.createElement("video");
  probe.preload = "metadata";
  probe.muted = true;
  probe.onloadedmetadata = () => {
    if (probe.videoWidth > 0 && probe.videoHeight > 0) onRatio(probe.videoWidth / probe.videoHeight);
  };
  probe.src = url;
  return () => {
    probe.onloadedmetadata = null;
    probe.removeAttribute("src");
    probe.load();
  };
}
