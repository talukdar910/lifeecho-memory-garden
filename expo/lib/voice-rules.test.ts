import { expect, test } from "bun:test";

import { MAX_VOICE_SECONDS, voiceFileType, voiceLength, voiceLimitReached } from "./voice-rules";

test("voice messages stop at two minutes", () => {
  expect(MAX_VOICE_SECONDS).toBe(120);
  expect(voiceLimitReached(119)).toBe(false);
  expect(voiceLimitReached(120)).toBe(true);
});

test("recording length reads as minutes and seconds", () => {
  expect(voiceLength(7)).toBe("0:07");
  expect(voiceLength(90)).toBe("1:30");
});

test("a recording is always stored as sound", () => {
  expect(voiceFileType(null, true)).toEqual({ mimeType: "audio/mp4", extension: "m4a" });
  expect(voiceFileType("video/webm;codecs=opus", false)).toEqual({ mimeType: "audio/webm", extension: "webm" });
  expect(voiceFileType("audio/mp4", false)).toEqual({ mimeType: "audio/mp4", extension: "m4a" });
  expect(voiceFileType("", false)).toEqual({ mimeType: "audio/webm", extension: "webm" });
});
