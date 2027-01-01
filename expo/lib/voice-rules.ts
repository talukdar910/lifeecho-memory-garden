/** Voice messages stop recording at two minutes, the same as on the website. */
export const MAX_VOICE_SECONDS = 120;

/** "0:07", "1:30". */
export function voiceLength(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Whether a recording that has run this long must stop now. */
export function voiceLimitReached(seconds: number): boolean {
  return seconds >= MAX_VOICE_SECONDS;
}

/** The file type and ending to store a recording under; phones record AAC in an .m4a file. */
export function voiceFileType(reported: string | null | undefined, native: boolean): { mimeType: string; extension: string } {
  if (native) return { mimeType: "audio/mp4", extension: "m4a" };
  const subtype = (reported ?? "").split(";")[0]?.split("/")[1]?.trim().toLowerCase();
  if (!subtype || !/^[a-z0-9]{1,8}$/.test(subtype)) return { mimeType: "audio/webm", extension: "webm" };
  // The file is sound only, whatever container the browser names.
  return { mimeType: `audio/${subtype}`, extension: subtype === "mp4" ? "m4a" : subtype };
}
