import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { voiceLength, voiceLimitReached } from "@/lib/voice-rules";

export interface RecordedVoice {
  uri: string;
  seconds: number;
}

// Speech needs little: one channel keeps a two-minute message around 1 MB.
const OPTIONS = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };

/**
 * Records a voice message as soon as it appears, and stops by itself at the longest allowed length.
 * Shown in place of the message field while recording.
 */
export function VoiceRecorder({
  onDone,
  onCancel,
  onProblem,
}: {
  onDone: (voice: RecordedVoice) => void;
  onCancel: () => void;
  onProblem: (message: string) => void;
}) {
  const colors = useThemeColors();
  const recorder = useAudioRecorder(OPTIONS);
  // null until the microphone has started.
  const [seconds, setSeconds] = useState<number | null>(null);
  const began = useRef(0);
  const ending = useRef(false);
  const handlers = useRef({ onDone, onCancel, onProblem });
  handlers.current = { onDone, onCancel, onProblem };

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!live) return;
        if (!permission.granted) {
          handlers.current.onProblem("Atternis Life can't use the microphone. Allow it in your phone's settings to record voice messages.");
          return;
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!live) return;
        recorder.record();
        began.current = Date.now();
        setSeconds(0);
      } catch {
        if (live) handlers.current.onProblem("The microphone couldn't be started. Try again.");
      }
    })();
    return () => {
      live = false;
      // Sound goes back to the speaker once the recorder is gone.
      void setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    };
  }, [recorder]);

  const finish = useCallback(
    async (keep: boolean) => {
      if (ending.current) return;
      ending.current = true;
      try {
        await recorder.stop();
        const uri = recorder.uri;
        if (!keep) handlers.current.onCancel();
        else if (uri) handlers.current.onDone({ uri, seconds: Math.max(1, Math.round((Date.now() - began.current) / 1000)) });
        else handlers.current.onProblem("That recording couldn't be saved. Try again.");
      } catch {
        if (keep) handlers.current.onProblem("That recording couldn't be saved. Try again.");
        else handlers.current.onCancel();
      }
    },
    [recorder],
  );

  const started = seconds !== null;
  useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - began.current) / 1000);
      setSeconds(elapsed);
      if (voiceLimitReached(elapsed)) void finish(true);
    }, 250);
    return () => clearInterval(timer);
  }, [started, finish]);

  return (
    <View className="min-h-[52px] flex-row items-center gap-stack rounded-[28px] border border-primary bg-card p-1 pl-4">
      <View className="h-[10px] w-[10px] rounded-full bg-destructive" />
      <Text className="flex-1 text-foreground" accessibilityLiveRegion="none">
        {started ? `Recording ${voiceLength(seconds)}` : "Starting the microphone…"}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Discard recording"
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
        onPress={() => (started ? void finish(false) : handlers.current.onCancel())}
      >
        <SymbolView {...symbolProps("xmark")} size={22} tintColor={colors.primary} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Stop recording"
        accessibilityState={{ disabled: !started }}
        disabled={!started}
        className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80 ${started ? "" : "opacity-50"}`}
        onPress={() => void finish(true)}
      >
        <SymbolView {...symbolProps("stop")} size={22} tintColor={colors.primaryForeground} />
      </Pressable>
    </View>
  );
}
