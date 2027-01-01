import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_VOICE_SECONDS } from "@/lib/message-rules";

export interface VoiceRecording {
  blob: Blob;
  contentType: string;
  extension: string;
  seconds: number;
}

/** Whether this browser can record from the microphone. Read after the page has loaded. */
export function canRecordVoice(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

/**
 * Records a voice message from the microphone. Recording stops by itself at the longest allowed length.
 * `start` rejects when the member refuses the microphone.
 */
export function useVoiceRecorder(onDone: (recording: VoiceRecording) => void) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const keep = useRef(true);
  const done = useRef(onDone);
  done.current = onDone;

  const finish = useCallback((save: boolean) => {
    keep.current = save;
    clearInterval(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
    setSeconds(null);
  }, []);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    const began = Date.now();
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!keep.current || !chunks.length) return;
      // The file is audio only, whatever container the browser names.
      const contentType = `audio/${(rec.mimeType || type || "audio/webm").split(";")[0]?.split("/")[1] ?? "webm"}`;
      const extension = contentType === "audio/mp4" ? "m4a" : (contentType.split("/")[1] ?? "webm");
      done.current({
        blob: new Blob(chunks, { type: contentType }),
        contentType,
        extension,
        seconds: Math.max(1, Math.round((Date.now() - began) / 1000)),
      });
    };
    recorder.current = rec;
    keep.current = true;
    rec.start();
    setSeconds(0);
    timer.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - began) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_VOICE_SECONDS) finish(true);
    }, 250);
  }, [finish]);

  useEffect(() => () => finish(false), [finish]);

  return { recording: seconds !== null, seconds: seconds ?? 0, start, stop: () => finish(true), cancel: () => finish(false) };
}
