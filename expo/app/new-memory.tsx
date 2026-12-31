import { Image } from "expo-image";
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
import { canPickPhotos, PhotoTooLargeError, pickPhoto, uploadPhoto, type PickedPhoto } from "@/lib/media";
import { useHeaderOptions } from "@/lib/screen";
import { radius, space } from "@/lib/theme";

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
  const header = useHeaderOptions("Add a memory");
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [privacy, setPrivacy] = useState<Privacy>("private");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const choosePhoto = async () => {
    setProblem("");
    try {
      const picked = await pickPhoto();
      if (picked) setPhoto(picked);
    } catch (error) {
      setProblem(error instanceof PhotoTooLargeError ? "That photo is larger than 50 MB. Choose a smaller one." : "The photo couldn't be opened. Try another one.");
    }
  };

  const save = async () => {
    if (!title.trim()) return setProblem("Give this memory a title.");
    if (!photo && !body.trim()) return setProblem("Write a few words about this memory, or add a photo.");
    setBusy(true);
    setProblem("");
    try {
      const text = body.trim();
      if (photo) {
        const mediaPath = await uploadPhoto(photo, "memory");
        await createMemory({ title: title.trim(), privacy, kind: "photo", mediaPath, ...(text ? { body: text } : {}) });
      } else {
        await createMemory({ title: title.trim(), body: text, privacy });
      }
      toast.show({ message: "Memory saved" });
      router.back();
    } catch (error) {
      setProblem(
        error instanceof PhotoTooLargeError
          ? "That photo is larger than 50 MB. Choose a smaller one."
          : "Your memory wasn't saved. Check your connection and try again.",
      );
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
          <Text variant="caption">Photo</Text>
          {photo ? (
            <>
              <Image
                source={{ uri: photo.uri }}
                style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.card }}
                contentFit="cover"
                accessibilityLabel="The photo for this memory"
              />
              <View className="flex-row gap-item">
                <Button variant="tinted" className="flex-1" disabled={busy} onPress={() => void choosePhoto()}>
                  Change photo
                </Button>
                <Button variant="ghost" className="flex-1" disabled={busy} onPress={() => setPhoto(null)}>
                  Remove photo
                </Button>
              </View>
            </>
          ) : canPickPhotos ? (
            <Button variant="tinted" disabled={busy} onPress={() => void choosePhoto()}>
              Add a photo
            </Button>
          ) : (
            <Text variant="caption">Update Atternis Life to add photos.</Text>
          )}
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
