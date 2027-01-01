import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, type ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SiteCredit } from "@/components/app-brand";
import { ListMessage } from "@/components/list-states";
import { PORTRAIT, ProfileHeader } from "@/components/profile-header";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { type GetMyProfileOutput, type ListLegacyContactsOutput, type ListMyMemoriesOutput, updateMyProfile } from "@/lib/api.gen";
import { countryName } from "@/lib/countries";
import { formatDate, PRIVACY_LABEL } from "@/lib/format";
import { canPickPhotos, PhotoTooLargeError, pickPhoto, uploadPhoto } from "@/lib/media";
import { forgetThisPhone } from "@/lib/push";
import { getMyProfile, isSampleData, listLegacyContacts, listMyMemories } from "@/lib/sample-data";
import { useTabContentStyle } from "@/lib/screen";
import { signOut } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Contact = ListLegacyContactsOutput["contacts"][number];

export default function ProfileScreen() {
  const contentStyle = useTabContentStyle();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const scroll = useRef<ScrollViewInstance>(null);
  const sections = useRef({ memories: 0, legacy: 0 });
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<ListMyMemoriesOutput | null>(null);
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [savingPicture, setSavingPicture] = useState(false);

  const load = useCallback(async () => {
    // Memories and legacy contacts are extras on this screen: if one fails, the profile still shows.
    void listMyMemories()
      .then(setRecent)
      .catch(() => undefined);
    void listLegacyContacts()
      .then((result) => setContacts(result.contacts))
      .catch(() => undefined);
    try {
      setProfile(await getMyProfile());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const changePicture = async () => {
    if (!canPickPhotos || isSampleData()) return router.push("/edit-profile");
    try {
      const picked = await pickPhoto({ square: true });
      if (!picked) return;
      setSavingPicture(true);
      const avatarPath = await uploadPhoto(picked, "avatar");
      setProfile(await updateMyProfile({ avatarPath }));
      toast.show({ message: "Profile picture updated" });
    } catch (error) {
      toast.show({
        message:
          error instanceof PhotoTooLargeError
            ? "That picture is larger than 50 MB. Choose a smaller one."
            : "Your picture wasn't changed. Check your connection and try again.",
      });
    } finally {
      setSavingPicture(false);
    }
  };

  const goTo = (section: "memories" | "legacy") =>
    scroll.current?.scrollTo({ y: Math.max(0, sections.current[section] - insets.top - space.inset), animated: true });

  const name = profile?.name ?? "Member";
  const firstName = name.split(" ")[0] || "you";
  const memories = recent?.memories.slice(0, 5) ?? [];
  const details = profile
    ? [
        ["Country", countryName(profile.country)],
        ["Born", formatDate(profile.dateOfBirth)],
        ["Member since", formatDate(profile.memberSince)],
      ].filter((detail): detail is [string, string] => !!detail[1])
    : [];
  const rows = [
    { label: "Blocked members", onPress: () => router.push("/blocked"), destructive: false },
    { label: "Privacy", onPress: () => router.push("/privacy"), destructive: false },
    {
      label: "Sign out",
      onPress: () =>
        void forgetThisPhone()
          .catch(() => undefined)
          .then(signOut),
      destructive: false,
    },
    { label: "Delete account", onPress: () => router.push("/delete-account"), destructive: true },
  ];

  const { paddingTop, paddingBottom, paddingHorizontal, ...column } = contentStyle;
  const link = "min-h-[44px] flex-row items-center justify-center gap-stack px-inset active:opacity-70";

  return (
    <ScrollView ref={scroll} className="flex-1 bg-background" contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom }}>
      {profile ? (
        <ProfileHeader
          name={name}
          avatarUrl={profile.avatarUrl}
          archived={profile.archived}
          paddingTop={insets.top + space.inline}
          top={
            <View className="w-full flex-row justify-end">
              <Pressable
                accessibilityRole="button"
                className="min-h-[44px] flex-row items-center gap-stack rounded-full border-hairline border-border bg-background/60 px-inset active:opacity-70"
                onPress={() => router.push("/edit-profile")}
              >
                <SymbolView {...symbolProps("pencil")} size={18} tintColor={colors.primary} />
                <Text className="text-primary">Edit Profile</Text>
              </Pressable>
            </View>
          }
          badge={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
              disabled={savingPicture}
              className="h-[44px] w-[44px] items-center justify-center rounded-full border-hairline border-primary bg-background active:opacity-70"
              onPress={() => void changePicture()}
            >
              {savingPicture ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <SymbolView {...symbolProps("camera")} size={20} tintColor={colors.primary} />
              )}
            </Pressable>
          }
        />
      ) : (
        <View style={{ ...column, paddingHorizontal, paddingTop }}>
          {failed ? (
            <ListMessage
              title="Your profile didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => void load() }}
            />
          ) : (
            <View className="mt-group items-center gap-item" accessibilityLabel="Loading">
              <View className="rounded-full bg-muted" style={{ width: PORTRAIT, height: PORTRAIT }} />
              <View className="h-[28px] w-[180px] rounded-control bg-muted" />
            </View>
          )}
        </View>
      )}

      <View style={{ ...column, paddingHorizontal }}>
        {profile ? (
          <>
            <View className="mt-stack items-center">
              <Pressable accessibilityRole="button" className={link} onPress={() => goTo("memories")}>
                <Text className="text-[21px] leading-[26px]">Memories</Text>
              </Pressable>
              <Pressable accessibilityRole="button" className={link} onPress={() => goTo("legacy")}>
                <Text className="text-[21px] leading-[26px] text-muted-foreground">Legacy Contacts</Text>
              </Pressable>
              <Pressable accessibilityRole="button" className={link} onPress={() => router.push("/public-profile")}>
                <SymbolView {...symbolProps("eye")} size={20} tintColor={colors.mutedForeground} />
                <Text className="text-[21px] leading-[26px] text-muted-foreground">View Profile</Text>
              </Pressable>
            </View>

            {profile.missing.length > 0 ? (
              <View className="mt-group items-center gap-stack">
                <Text className="text-center text-muted-foreground">{`Still to add: ${profile.missing.join(", ")}.`}</Text>
                <Button variant="tinted" onPress={() => router.push("/edit-profile")}>
                  Finish your profile
                </Button>
              </View>
            ) : null}

            <View className="mt-group gap-stack">
              <Text variant="subtitle" accessibilityRole="header" className="text-primary">
                {`About ${firstName}`}
              </Text>
              <Text className={profile.bio ? "" : "text-muted-foreground"}>
                {profile.bio || "Add a few words about yourself with Edit Profile."}
              </Text>
              {details.map(([label, value]) => (
                <View key={label} className="flex-row gap-item">
                  <Text className="w-[112px] text-muted-foreground">{label}</Text>
                  <Text className="flex-1" numberOfLines={1}>
                    {value}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        {recent ? (
          <View
            className="mt-group"
            onLayout={(event) => {
              sections.current.memories = event.nativeEvent.layout.y;
            }}
          >
            <Text variant="subtitle" accessibilityRole="header" className="text-primary">
              Memories
            </Text>
            {memories.length === 0 ? (
              <Text className="mt-stack text-muted-foreground">Your memories will appear here once you add the first one.</Text>
            ) : (
              <View className="mt-stack">
                {memories.map((memory, i) => (
                  <Pressable
                    key={memory.id}
                    accessibilityRole="button"
                    className={`min-h-[60px] flex-row items-center gap-item py-stack active:opacity-70 ${i > 0 ? "border-t-hairline border-border" : ""}`}
                    onPress={() => router.push("/memories")}
                  >
                    <View className="flex-1">
                      <Text numberOfLines={1}>{memory.title}</Text>
                      <Text variant="caption" numberOfLines={1}>
                        {[(memory.memoryDate ?? memory.createdAt).slice(0, 4), PRIVACY_LABEL[memory.privacy] ?? "Other"].join(" · ")}
                      </Text>
                    </View>
                    <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
                  </Pressable>
                ))}
              </View>
            )}
            <Button variant="tinted" className="mt-item rounded-full" onPress={() => router.push(recent.total > 0 ? "/memories" : "/new-memory")}>
              {recent.total > 0 ? `Open all ${recent.total} memories` : "Add your first memory"}
            </Button>
          </View>
        ) : null}

        {contacts ? (
          <View
            className="mt-group"
            onLayout={(event) => {
              sections.current.legacy = event.nativeEvent.layout.y;
            }}
          >
            <Text variant="subtitle" accessibilityRole="header" className="text-primary">
              Legacy Contacts
            </Text>
            <Text variant="caption" className="mt-inline">
              Only these people can open your Legacy memories, and only after your passing is formally verified.
            </Text>
            {contacts.length === 0 ? (
              <Text className="mt-item text-muted-foreground">No legacy contacts yet. Add the family members or friends you trust.</Text>
            ) : (
              <View className="mt-stack">
                {contacts.map((contact, i) => {
                  const label = contact.name || contact.email;
                  return (
                    <Pressable
                      key={contact.id}
                      accessibilityRole="button"
                      className={`min-h-[64px] flex-row items-center gap-item py-stack active:opacity-70 ${i > 0 ? "border-t-hairline border-border" : ""}`}
                      onPress={() => router.push("/legacy-contacts")}
                    >
                      <View className="h-[48px] w-[48px] items-center justify-center rounded-full border-hairline border-primary bg-card">
                        <Text face="display" className="text-[20px] leading-[26px] text-primary">
                          {label.trim().charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text numberOfLines={1}>{label}</Text>
                        {contact.name ? (
                          <Text variant="caption" numberOfLines={1}>
                            {contact.email}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
            {profile?.archived ? null : (
              <Button className="mt-item rounded-full" onPress={() => router.push("/legacy-contacts")}>
                Add Legacy Contact
              </Button>
            )}
          </View>
        ) : null}

        <View className="mt-group">
          {rows.map((row, i) => (
            <Pressable
              key={row.label}
              accessibilityRole="button"
              className={`min-h-[52px] flex-row items-center justify-between active:opacity-70 ${i > 0 ? "border-t-hairline border-border" : ""}`}
              onPress={row.onPress}
            >
              <Text className={row.destructive ? "text-destructive" : "text-foreground"}>{row.label}</Text>
              {row.label === "Sign out" ? null : <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />}
            </Pressable>
          ))}
        </View>

        <View className="mt-group">
          <SiteCredit />
        </View>
      </View>
    </ScrollView>
  );
}
