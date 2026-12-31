import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteMyMemory, updateMyMemory } from "@/lib/api.gen";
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

const isPrivacy = (value: string | undefined): value is Privacy => value === "private" || value === "legacy" || value === "public";

export default function EditMemoryScreen() {
  const header = useHeaderOptions("Memory");
  const toast = useToast();
  const params = useLocalSearchParams<{ id: string; title?: string; privacy?: string }>();
  const [privacy, setPrivacy] = useState<Privacy>(isPrivacy(params.privacy) ? params.privacy : "private");
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const change = async (next: Privacy) => {
    const before = privacy;
    if (next === before) return;
    setPrivacy(next);
    setProblem("");
    try {
      await updateMyMemory({ id: params.id, privacy: next });
      toast.show({ message: next === "public" ? "Shared with the Community" : next === "legacy" ? "Kept for your Legacy contacts" : "Only you can see it now" });
    } catch {
      setPrivacy(before);
      setProblem("That change wasn't saved. Check your connection and try again.");
    }
  };

  const remove = async () => {
    if (!armed) return setArmed(true);
    setBusy(true);
    setProblem("");
    try {
      await deleteMyMemory({ id: params.id });
      toast.show({ message: "Memory deleted" });
      router.back();
    } catch {
      setProblem("This memory wasn't deleted. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={header} />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}>
        {params.title ? <Text variant="subtitle">{params.title}</Text> : null}
        <View className="gap-stack">
          <Text variant="caption">Who can see it</Text>
          <SegmentedControl options={OPTIONS} value={privacy} onChange={(next) => void change(next)} />
          <Text variant="caption">{HINT[privacy]}</Text>
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <View className="mt-group gap-stack">
          {armed ? <Text className="text-muted-foreground">This removes the memory and its photo, video or audio for good.</Text> : null}
          <Button variant={armed ? "destructive" : "ghost"} disabled={busy} onPress={() => void remove()}>
            {busy ? "Deleting…" : armed ? "Delete permanently" : "Delete this memory"}
          </Button>
          {armed && !busy ? (
            <Button variant="ghost" onPress={() => setArmed(false)}>
              Keep this memory
            </Button>
          ) : null}
        </View>
      </ScrollView>
    </>
  );
}
