import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createMemory } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { space } from "@/lib/theme";

type Privacy = "private" | "legacy" | "public";

const OPTIONS: { label: string; value: Privacy }[] = [
  { label: "Only me", value: "private" },
  { label: "Legacy", value: "legacy" },
  { label: "Public", value: "public" },
];

const HINT: Record<Privacy, string> = {
  private: "Only you can see this memory.",
  legacy: "Your designated contacts can see it after your passing is verified.",
  public: "Members can see it in Community, and you can make it private again at any time.",
};

export default function NewMemoryScreen() {
  const header = useHeaderOptions("Write a memory");
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("private");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const save = async () => {
    if (!title.trim()) return setProblem("Give this memory a title.");
    if (!body.trim()) return setProblem("Write a few words about this memory.");
    setBusy(true);
    setProblem("");
    try {
      await createMemory({ title: title.trim(), body: body.trim(), privacy });
      toast.show({ message: "Memory saved" });
      router.back();
    } catch {
      setProblem("Your memory wasn't saved. Check your connection and try again.");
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
        <View className="gap-stack">
          <Text variant="caption">Title</Text>
          <Input accessibilityLabel="Title" value={title} onChangeText={setTitle} maxLength={120} autoFocus />
        </View>
        <View className="gap-stack">
          <Text variant="caption">Your memory</Text>
          <Input
            accessibilityLabel="Your memory"
            value={body}
            onChangeText={setBody}
            multiline
            maxLength={5000}
            textAlignVertical="top"
            className="min-h-[180px]"
          />
        </View>
        <View className="gap-stack">
          <Text variant="caption">Who can see it</Text>
          <SegmentedControl options={OPTIONS} value={privacy} onChange={setPrivacy} />
          <Text variant="caption">{HINT[privacy]}</Text>
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={() => void save()}>
          {busy ? "Saving…" : "Save memory"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
