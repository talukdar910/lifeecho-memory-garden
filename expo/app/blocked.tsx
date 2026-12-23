import { Stack } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, View } from "react-native";

import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { listBlockedMembers, unblockMember, type ListBlockedMembersOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { space } from "@/lib/theme";

type Member = ListBlockedMembersOutput["members"][number];

export default function BlockedScreen() {
  const header = useHeaderOptions("Blocked members");
  const toast = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");

  const load = useCallback(async () => {
    try {
      setMembers((await listBlockedMembers()).members);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const unblock = async (member: Member) => {
    setMembers((current) => current.filter((m) => m.id !== member.id));
    try {
      await unblockMember({ memberId: member.id });
      toast.show({ message: `${member.name} unblocked` });
    } catch {
      setMembers((current) => [member, ...current]);
      toast.show({ message: `${member.name} wasn't unblocked. Try again.` });
    }
  };

  return (
    <>
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1 bg-background"
        data={members}
        keyExtractor={(member) => member.id}
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.item }}
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton rows={2} />
          ) : status === "error" ? (
            <ListMessage
              title="This list didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : (
            <ListMessage title="Nobody is blocked" detail="Members you block from a Community memory appear here." />
          )
        }
        renderItem={({ item }) => (
          <View className="min-h-[52px] flex-row items-center gap-item">
            <Text className="flex-1" numberOfLines={1}>
              {item.name}
            </Text>
            <Button variant="tinted" accessibilityLabel={`Unblock ${item.name}`} onPress={() => void unblock(item)}>
              Unblock
            </Button>
          </View>
        )}
      />
    </>
  );
}
