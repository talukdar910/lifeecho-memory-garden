import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { CountryField } from "@/components/country-field";
import { ListMessage } from "@/components/list-states";
import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getMyProfile, updateMyProfile } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { canPickPhotos, PhotoTooLargeError, pickPhoto, uploadPhoto, type PickedPhoto } from "@/lib/media";
import { useHeaderOptions } from "@/lib/screen";
import { birthDateProblem, toDateOnly } from "@/lib/signup-rules";
import { space } from "@/lib/theme";

export default function EditProfileScreen() {
  const header = useHeaderOptions("Edit profile");
  const toast = useToast();
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [country, setCountry] = useState("");
  const [birth, setBirth] = useState(() => new Date(1990, 0, 1));
  const [birthChosen, setBirthChosen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const load = async () => {
    try {
      const profile = await getMyProfile();
      setName(profile.name ?? "");
      setBio(profile.bio ?? "");
      setCountry(profile.country ?? "");
      setAvatarUrl(profile.avatarUrl);
      if (profile.dateOfBirth) {
        // A calendar date: read at local noon so no timezone shifts the day.
        setBirth(new Date(`${profile.dateOfBirth}T12:00:00`));
        setBirthChosen(true);
      }
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const choosePhoto = async () => {
    setProblem("");
    try {
      const picked = await pickPhoto({ square: true });
      if (picked) setPhoto(picked);
    } catch (error) {
      setProblem(error instanceof PhotoTooLargeError ? "That picture is larger than 50 MB. Choose a smaller one." : "The picture couldn't be opened. Try another one.");
    }
  };

  const save = async () => {
    if (!name.trim()) return setProblem("Please enter your full name.");
    const dateOfBirth = birthChosen ? toDateOnly(birth) : "";
    const invalid = birthDateProblem(dateOfBirth);
    if (invalid) return setProblem(invalid);
    if (!country) return setProblem("Please choose your country.");
    setBusy(true);
    setProblem("");
    try {
      const avatarPath = photo ? await uploadPhoto(photo, "avatar") : undefined;
      await updateMyProfile({ name: name.trim(), bio: bio.trim(), country, dateOfBirth, ...(avatarPath ? { avatarPath } : {}) });
      toast.show({ message: "Profile saved" });
      router.back();
    } catch (error) {
      setProblem(
        error instanceof PhotoTooLargeError
          ? "That picture is larger than 50 MB. Choose a smaller one."
          : "Your profile wasn't saved. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (status !== "ready") {
    return (
      <>
        <Stack.Screen options={header} />
        <View className="flex-1 bg-background" style={{ padding: space.margin }}>
          {status === "error" ? (
            <ListMessage
              title="Your profile didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : (
            <View className="items-center gap-item" accessibilityLabel="Loading">
              <View className="h-[104px] w-[104px] rounded-full bg-muted" />
              <View className="h-[48px] w-full rounded-control bg-muted" />
              <View className="h-[48px] w-full rounded-control bg-muted" />
            </View>
          )}
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        <View className="items-center gap-item">
          <Avatar url={photo?.uri ?? avatarUrl} name={name || "Member"} size={104} />
          {canPickPhotos ? (
            <Button variant="tinted" disabled={busy} onPress={() => void choosePhoto()}>
              {photo || avatarUrl ? "Change profile picture" : "Add profile picture"}
            </Button>
          ) : (
            <Text variant="caption">Update Atternis Life to change your picture.</Text>
          )}
        </View>
        <View className="gap-stack">
          <Text variant="caption">Full name</Text>
          <Input accessibilityLabel="Full name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={120} />
        </View>
        <View className="gap-stack">
          <Text variant="caption">About you</Text>
          <Input
            accessibilityLabel="About you"
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={1000}
            textAlignVertical="top"
            className="min-h-[120px]"
          />
        </View>
        <DateField
          label="Date of birth"
          value={birth}
          onChange={(date) => {
            setBirth(date);
            setBirthChosen(true);
          }}
        />
        <View className="gap-stack">
          <Text variant="caption">Country</Text>
          <CountryField value={country} onChange={setCountry} />
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={() => void save()}>
          {busy ? "Saving…" : "Save profile"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
