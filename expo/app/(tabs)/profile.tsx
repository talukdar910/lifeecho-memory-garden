import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ListMessage } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type GetMyProfileOutput, type ListMyMemoriesOutput } from "@/lib/api.gen";
import { getMyProfile, listMyMemories } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate, PRIVACY_LABEL } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { forgetThisPhone } from "@/lib/push";
import { signOut } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

// The same world map as the website's profile; it is part of the design and the same for every member.
const cover = require("../../assets/profile-cover.webp");
const COVER_HEIGHT = 288;
const PORTRAIT = 152;

export default function ProfileScreen() {
  const contentStyle = useTabContentStyle();
  const colors = useThemeColors();
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState<ListMyMemoriesOutput | null>(null);

  const load = useCallback(async () => {
    // The memories list is an extra on this screen: if it fails, the profile still shows.
    void listMyMemories()
      .then(setRecent)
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

  const name = profile?.name ?? "Member";
  const rows = [
    { label: "Edit profile", onPress: () => router.push("/edit-profile"), destructive: false },
    {
      label: "Legacy contacts",
      onPress: () => router.push("/legacy-contacts"),
      destructive: false,
    },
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
  const firstName = name.split(" ")[0] || "you";
  const memories = recent?.memories.slice(0, 5) ?? [];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom }}
    >
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: COVER_HEIGHT }}
      >
        <Image
          source={cover}
          style={[StyleSheet.absoluteFill, { opacity: 0.6 }]}
          contentFit="cover"
        />
        <LinearGradient
          colors={["transparent", "transparent", colors.background]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View style={{ ...column, paddingHorizontal, paddingTop }}>
        <Text variant="title" accessibilityRole="header">
          Profile
        </Text>
        {profile ? (
          <View className="mt-inset items-center gap-stack">
            <View className="rounded-full border-2 border-primary bg-card p-[3px]">
              <Avatar url={profile.avatarUrl} name={name} size={PORTRAIT} />
            </View>
            <Text variant="title" className="mt-stack text-center text-primary">
              {name}
            </Text>
            <View className="flex-row items-center gap-stack">
              <View
                className={
                  profile.archived
                    ? "h-[10px] w-[10px] rounded-full bg-muted-foreground"
                    : "h-[10px] w-[10px] rounded-full bg-[#34d399]"
                }
              />
              <Text variant="caption">{profile.archived ? "Remembered" : "Alive & active"}</Text>
            </View>
            <Text variant="caption" className="text-center">
              {[
                countryName(profile.country),
                profile.memberSince ? `Member since ${formatDate(profile.memberSince)}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            {profile.missing.length > 0 ? (
              <View className="mt-inset items-center gap-stack">
                <Text className="text-center text-muted-foreground">{`Still to add: ${profile.missing.join(", ")}.`}</Text>
                <Button variant="tinted" onPress={() => router.push("/edit-profile")}>
                  Finish your profile
                </Button>
              </View>
            ) : null}
          </View>
        ) : failed ? (
          <ListMessage
            title="Your profile didn't load"
            detail="Check your connection and try again."
            action={{ label: "Try again", onPress: () => void load() }}
          />
        ) : (
          <View className="mt-inset items-center gap-item" accessibilityLabel="Loading">
            <View className="rounded-full bg-muted" style={{ width: PORTRAIT, height: PORTRAIT }} />
            <View className="h-[22px] w-[180px] rounded-control bg-muted" />
          </View>
        )}

        {profile ? (
          <View className="mt-group gap-stack">
            <Text variant="subtitle" accessibilityRole="header" className="text-primary">
              {`About ${firstName}`}
            </Text>
            <Text className={profile.bio ? "" : "text-muted-foreground"}>
              {profile.bio || "Add a few words about yourself with Edit profile."}
            </Text>
          </View>
        ) : null}

        {recent ? (
          <View className="mt-group">
            <Text variant="subtitle" accessibilityRole="header" className="text-primary">
              Memories
            </Text>
            {memories.length === 0 ? (
              <Text className="mt-stack text-muted-foreground">
                Your memories will appear here once you add the first one.
              </Text>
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
                        {[
                          (memory.memoryDate ?? memory.createdAt).slice(0, 4),
                          PRIVACY_LABEL[memory.privacy] ?? "Other",
                        ].join(" · ")}
                      </Text>
                    </View>
                    <SymbolView
                      {...symbolProps("chevron.right")}
                      size={16}
                      tintColor={colors.mutedForeground}
                    />
                  </Pressable>
                ))}
              </View>
            )}
            <Button
              variant="tinted"
              className="mt-item"
              onPress={() => router.push(recent.total > 0 ? "/memories" : "/new-memory")}
            >
              {recent.total > 0 ? `Open all ${recent.total} memories` : "Add your first memory"}
            </Button>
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
              <Text className={row.destructive ? "text-destructive" : "text-foreground"}>
                {row.label}
              </Text>
              {row.label === "Sign out" ? null : (
                <SymbolView
                  {...symbolProps("chevron.right")}
                  size={16}
                  tintColor={colors.mutedForeground}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
