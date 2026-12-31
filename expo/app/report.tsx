import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { blockMember, reportMemory, reportMessage, unblockMember } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { space } from "@/lib/theme";

export default function ReportScreen() {
  const header = useHeaderOptions("Report or block");
  const toast = useToast();
  const { memoryId, messageId, authorId, authorName } = useLocalSearchParams<{ memoryId?: string; messageId?: string; authorId: string; authorName: string }>();
  const thing = messageId ? "message" : "memory";
  const name = authorName || "this member";
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const send = async () => {
    if (reason.trim().length < 3) return setProblem(`Say in a few words what is wrong with this ${thing}.`);
    setBusy(true);
    setProblem("");
    try {
      if (messageId) await reportMessage({ messageId, reason: reason.trim() });
      else if (memoryId) await reportMemory({ memoryId, reason: reason.trim() });
      else return;
      toast.show({ message: "Report sent to the Atternis Life team" });
      router.back();
    } catch {
      setProblem("Your report wasn't sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const block = async () => {
    setBusy(true);
    setProblem("");
    try {
      await blockMember({ memberId: authorId });
      toast.show({
        message: `${name} blocked`,
        action: { label: "Undo", onPress: () => void unblockMember({ memberId: authorId }).catch(() => undefined) },
      });
      router.back();
    } catch {
      setProblem(`${name} wasn't blocked. Check your connection and try again.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        {messageId || memoryId ? (
        <View className="gap-stack">
          <Text variant="subtitle">{`Report this ${thing}`}</Text>
          <Text className="text-muted-foreground">The Atternis Life team reviews it. {name} won't see who reported it.</Text>
          <Input
            accessibilityLabel={`What is wrong with this ${thing}`}
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={500}
            textAlignVertical="top"
            className="min-h-[120px]"
          />
          <Button disabled={busy} onPress={() => void send()}>
            Send report
          </Button>
        </View>
        ) : null}
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <View className="mt-group gap-stack">
          <Text variant="subtitle">Block {name}</Text>
          <Text className="text-muted-foreground">Their memories and messages no longer reach you, and they can't message you. They aren't told.</Text>
          <Button variant="tinted" disabled={busy} onPress={() => void block()}>
            {`Block ${name}`}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
