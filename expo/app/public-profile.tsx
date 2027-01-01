import { router, Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListMessage } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { PORTRAIT, ProfileHeader } from "@/components/profile-header";
import { Text } from "@/components/ui/Text";
import { type GetMyProfileOutput, type ListMyMemoriesOutput } from "@/lib/api.gen";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { readable } from "@/lib/layout";
import { getMyProfile, listMyMemories } from "@/lib/sample-data";
import { useHeaderOptions } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Memory = ListMyMemoriesOutput["memories"][number];

// The member's memories arrive 30 at a time; this many pages are read to collect the Public ones.
const MAX_PAGES = 20;

const monthYear = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

const kindLabel = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1);

/** The member's own profile as everyone else sees it: basics and Public memories only. */
export default function PublicProfileScreen() {
  const header = useHeaderOptions("Public view");
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  const load = useCallback(async () => {
    try {
      const [mine, first] = await Promise.all([getMyProfile(), listMyMemories()]);
      const shared = first.memories.filter((memory) => memory.privacy === "public");
      let next = first.nextOffset;
      for (let page = 1; next !== null && page < MAX_PAGES; page++) {
        const more = await listMyMemories({ offset: next });
        shared.push(...more.memories.filter((memory) => memory.privacy === "public"));
        next = more.nextOffset;
      }
      setProfile(mine);
      setMemories(shared);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const name = profile?.name ?? "Member";
  const firstName = name.split(" ")[0] || "this member";
  const column = { ...readable, paddingHorizontal: space.margin };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        data={profile ? memories : []}
        keyExtractor={(memory) => memory.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          profile ? (
            <View>
              <ProfileHeader
                name={name}
                avatarUrl={profile.avatarUrl}
                archived={profile.archived}
                paddingTop={space.inset}
                top={
                  <View className="flex-row items-center gap-stack">
                    <SymbolView {...symbolProps("globe")} size={16} tintColor={colors.mutedForeground} />
                    <Text variant="caption">Public memories</Text>
                  </View>
                }
                meta={[countryName(profile.country), profile.memberSince ? `Member since ${monthYear(profile.memberSince)}` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              />
              <View style={column}>
                {profile.bio ? (
                  <View className="mt-inset gap-stack">
                    <Text variant="subtitle" accessibilityRole="header" className="text-primary">
                      {`About ${firstName}`}
                    </Text>
                    <Text>{profile.bio}</Text>
                  </View>
                ) : null}
                <Text variant="subtitle" accessibilityRole="header" className="mb-item mt-group text-primary">
                  Memories
                </Text>
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={column}>
            {status === "loading" ? (
              <View className="mt-pause items-center gap-item" accessibilityLabel="Loading">
                <View className="rounded-full bg-muted" style={{ width: PORTRAIT, height: PORTRAIT }} />
                <View className="h-[28px] w-[180px] rounded-control bg-muted" />
              </View>
            ) : status === "error" ? (
              <ListMessage
                title="Your public view didn't load"
                detail="Check your connection and try again."
                action={{
                  label: "Try again",
                  onPress: () => {
                    setStatus("loading");
                    void load();
                  },
                }}
              />
            ) : (
              <ListMessage
                title="Nothing shared publicly yet"
                detail="Memories you mark Public appear here for everyone to read."
                action={{ label: "Open my memories", onPress: () => router.push("/memories") }}
              />
            )}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: space.item }} />}
        renderItem={({ item }) => (
          <View style={column}>
            <View className="gap-stack rounded-[20px] border-hairline border-border bg-card p-inset">
              <Text variant="caption">
                {[kindLabel(item.kind), formatDate(item.memoryDate ?? item.createdAt)].filter(Boolean).join(" · ")}
              </Text>
              <Text variant="subtitle">{item.title}</Text>
              {item.body ? <Text className="text-muted-foreground">{item.body}</Text> : null}
              <MemoryMedia kind={item.kind} url={item.mediaUrl} title={item.title} />
            </View>
          </View>
        )}
      />
    </View>
  );
}
