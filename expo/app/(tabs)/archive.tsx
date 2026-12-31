import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Text } from "@/components/ui/Text";
import { type ListArchiveProfilesOutput } from "@/lib/api.gen";
import { listArchiveProfiles } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { lifeYears } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { space } from "@/lib/theme";

type Profile = ListArchiveProfilesOutput["profiles"][number];

export default function ArchiveScreen() {
  const contentStyle = useTabContentStyle();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [next, setNext] = useState<number | null>(null);
  const loadingMore = useRef(false);
  const loaded = useRef(false);

  const load = useCallback(async () => {
    try {
      const page = await listArchiveProfiles();
      setProfiles(page.profiles);
      setNext(page.nextAfterNumber);
      setStatus("ready");
      loaded.current = true;
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!loaded.current) void load();
    }, [load]),
  );

  const loadMore = async () => {
    if (next === null || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await listArchiveProfiles({ afterNumber: next });
      setProfiles((current) => {
        const seen = new Set(current.map((p) => p.id));
        return [...current, ...page.profiles.filter((p) => !seen.has(p.id))];
      });
      setNext(page.nextAfterNumber);
    } catch {
      // Keeps what is shown; the next scroll to the end tries again.
    } finally {
      loadingMore.current = false;
    }
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={profiles}
      keyExtractor={(profile) => profile.id}
      contentContainerStyle={{ ...contentStyle, gap: space.margin }}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View className="gap-inline">
          <Text variant="title" accessibilityRole="header">
            Memory Archive
          </Text>
          <Text variant="caption">Lives remembered, in the order they were entrusted.</Text>
        </View>
      }
      ListEmptyComponent={
        status === "loading" ? (
          <ListSkeleton />
        ) : status === "error" ? (
          <ListMessage
            title="The Archive didn't load"
            detail="Check your connection and try again."
            action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
          />
        ) : (
          <ListMessage title="No memorials yet" detail="Verified memorial profiles appear here." />
        )
      }
      renderItem={({ item }) => {
        const years = lifeYears(item.dateOfBirth, item.dateOfDeath);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open the memorial of ${item.fullName}`}
            className="min-h-[60px] flex-row items-center gap-inset active:opacity-70"
            onPress={() => router.push({ pathname: "/memorial/[number]", params: { number: String(item.profileNumber) } })}
          >
            <Avatar url={item.avatarUrl} name={item.fullName} size={60} />
            <View className="flex-1">
              <Text variant="subtitle" numberOfLines={2}>
                {item.fullName}
              </Text>
              {years ? <Text className="text-primary">{years}</Text> : null}
              <Text variant="caption" numberOfLines={1}>
                {[`Profile ${String(item.profileNumber).padStart(3, "0")}`, countryName(item.country)].filter(Boolean).join(" · ")}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}
