import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError, type GetArchiveProfileOutput } from "@/lib/api.gen";
import { getArchiveProfile } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate, lifeYears } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { fonts, space } from "@/lib/theme";

type Memory = GetArchiveProfileOutput["memories"][number];

const yearOf = (memory: Memory) => memory.memoryDate?.slice(0, 4) ?? "Undated";

/** A memorial: the inscription, then the life in memories. Read-only for every visitor. */
export default function MemorialScreen() {
  const header = useHeaderOptions("Memorial");
  const insets = useSafeAreaInsets();
  const { number } = useLocalSearchParams<{ number: string }>();
  const profileNumber = Number.parseInt(number, 10);
  const [data, setData] = useState<GetArchiveProfileOutput | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "missing" | "ready">("loading");

  const load = useCallback(async () => {
    if (!Number.isInteger(profileNumber) || profileNumber < 1) return setStatus("missing");
    try {
      setData(await getArchiveProfile({ profileNumber }));
      setStatus("ready");
    } catch (error) {
      setStatus(error instanceof ApiError && error.status === 404 ? "missing" : "error");
    }
  }, [profileNumber]);

  useEffect(() => {
    setStatus("loading");
    setData(null);
    void load();
  }, [load]);

  const profile = data?.profile;
  const memories = data?.memories ?? [];
  const open = (to: number) => router.replace({ pathname: "/memorial/[number]", params: { number: String(to) } });

  return (
    <>
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1 bg-background"
        data={memories}
        keyExtractor={(memory) => memory.id}
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.group }}
        ListHeaderComponent={
          profile ? (
            <View className="gap-group">
              <View className="items-center gap-stack">
                <Text className="text-primary" face="italic">
                  In loving memory
                </Text>
                <View className="my-stack">
                  <Avatar url={profile.avatarUrl} name={profile.fullName} size={128} />
                </View>
                <Text
                  accessibilityRole="header"
                  className="text-center text-foreground"
                  style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 41 }}
                >
                  {profile.fullName}
                </Text>
                <Text className="text-center text-muted-foreground" face="italic">
                  {[lifeYears(profile.dateOfBirth, profile.dateOfDeath), countryName(profile.country)].filter(Boolean).join(" · ")}
                </Text>
                <Text className="mt-stack text-primary" face="italic">
                  Forever remembered
                </Text>
                <Text variant="caption">{`Profile ${String(profile.profileNumber).padStart(3, "0")}`}</Text>
              </View>
              {profile.biography ? <Text>{profile.biography}</Text> : null}
              <View className="gap-inline">
                <Text variant="subtitle" accessibilityRole="header">
                  A life, in memories
                </Text>
                <Text variant="caption">{memories.length === 1 ? "1 memory preserved" : `${memories.length} memories preserved`}</Text>
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton />
          ) : status === "error" ? (
            <ListMessage
              title="This memorial didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : status === "missing" ? (
            <ListMessage title="Memorial not found" action={{ label: "Back to the Archive", onPress: () => router.back() }} />
          ) : (
            <ListMessage title="A memory worth keeping" detail="No memories are shared with you yet." />
          )
        }
        ListFooterComponent={
          data && (data.previousNumber || data.nextNumber) ? (
            <View className="flex-row gap-item">
              <View className="flex-1">
                {data.previousNumber ? (
                  <Button variant="tinted" onPress={() => open(data.previousNumber as number)}>
                    Previous profile
                  </Button>
                ) : null}
              </View>
              <View className="flex-1">
                {data.nextNumber ? (
                  <Button variant="tinted" onPress={() => open(data.nextNumber as number)}>
                    Next profile
                  </Button>
                ) : null}
              </View>
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const year = yearOf(item);
          const previous = index > 0 ? memories[index - 1] : undefined;
          return (
            <View className="gap-stack">
              {!previous || yearOf(previous) !== year ? (
                <Text variant="subtitle" className="text-primary">
                  {year}
                </Text>
              ) : null}
              <Text variant="caption">
                {item.memoryDate ? formatDate(item.memoryDate) : item.contribution ? "Shared remembrance" : `From ${profile?.fullName ?? "their"} memories`}
              </Text>
              <Text variant="subtitle">{item.title}</Text>
              {item.body ? <Text>{item.body}</Text> : null}
              <MemoryMedia kind={item.kind} url={item.mediaUrl} title={item.title} />
            </View>
          );
        }}
      />
    </>
  );
}
