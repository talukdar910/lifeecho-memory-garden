import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addConversationMembers,
  listConversationMembers,
  listMessageableMembers,
  startConversation,
  type ListMessageableMembersOutput,
} from "@/lib/api.gen";
import { countryName } from "@/lib/countries";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Member = ListMessageableMembersOutput["members"][number];

export default function NewChatScreen() {
  // With `addTo`, this screen adds people to that group instead of starting a chat.
  const { addTo, groupTitle } = useLocalSearchParams<{ addTo?: string; groupTitle?: string }>();
  const adding = !!addTo;
  const header = useHeaderOptions(adding ? "Add people" : "New chat");
  const toast = useToast();
  const [alreadyIn, setAlreadyIn] = useState<string[]>([]);
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState<Member[]>([]);
  const [groupName, setGroupName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const group = !adding && chosen.length >= 2;
  const shown = members.filter((m) => !alreadyIn.includes(m.id));

  useEffect(() => {
    if (!addTo) return;
    listConversationMembers({ id: addTo })
      .then((result) => setAlreadyIn(result.members.map((m) => m.id)))
      .catch(() => undefined);
  }, [addTo]);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      listMessageableMembers({ search: search.trim() })
        .then((result) => {
          if (!current) return;
          setMembers(result.members);
          setStatus("ready");
        })
        .catch(() => current && setStatus("error"));
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search, attempt]);

  const toggle = (member: Member) =>
    setChosen((list) => (list.some((m) => m.id === member.id) ? list.filter((m) => m.id !== member.id) : [...list, member]));

  const add = async () => {
    if (!addTo || !chosen.length) return;
    setBusy(true);
    setProblem("");
    try {
      await addConversationMembers({ id: addTo, memberIds: chosen.map((m) => m.id) });
      toast.show({ message: chosen.length === 1 ? `${chosen[0]?.name ?? "Member"} added` : `${chosen.length} people added` });
      router.back();
    } catch {
      setProblem("Nobody was added. One of these members may no longer be reachable, or the group is full.");
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    if (group && !groupName.trim()) return setProblem("Give the group a name.");
    const first = chosen[0];
    if (!first) return;
    setBusy(true);
    setProblem("");
    try {
      const { conversationId } = await startConversation({
        memberIds: chosen.map((m) => m.id),
        ...(group ? { groupName: groupName.trim() } : {}),
      });
      router.replace({
        pathname: "/chat",
        params: {
          conversationId,
          name: group ? groupName.trim() : first.name,
          group: group ? "1" : "0",
          otherMemberId: group ? "" : first.id,
        },
      });
    } catch {
      setProblem("The chat wasn't started. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1 bg-background"
        data={shown}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.stack }}
        ListHeaderComponent={
          <View className="gap-stack pb-item">
            <Text className="text-muted-foreground">
              {adding
                ? `They join ${groupTitle || "the group"} now and see its messages from this moment on.`
                : "Choose one member for a private chat, or several to start a group."}
            </Text>
            <Input accessibilityLabel="Find a member" placeholder="Find a member" value={search} onChangeText={setSearch} autoCorrect={false} />
            {chosen.length ? <Text variant="caption">{`Chosen: ${chosen.map((m) => m.name).join(", ")}`}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton rows={3} />
          ) : status === "error" ? (
            <ListMessage
              title="The members didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); setAttempt((n) => n + 1); } }}
            />
          ) : (
            <ListMessage
              title={search.trim() ? "No member matches that name" : adding ? "Nobody else to add" : "No members to message yet"}
              detail={adding ? "Everyone you can message is already in this group." : "Members who share in Community appear here."}
            />
          )
        }
        renderItem={({ item }) => {
          const picked = chosen.some((m) => m.id === item.id);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: picked }}
              accessibilityLabel={item.name}
              className="min-h-[56px] flex-row items-center gap-item active:opacity-70"
              onPress={() => toggle(item)}
            >
              <Avatar url={item.avatarUrl} name={item.name} />
              <View className="flex-1">
                <Text face="display" numberOfLines={1}>
                  {item.name}
                </Text>
                {item.country ? (
                  <Text variant="caption" numberOfLines={1}>
                    {countryName(item.country)}
                  </Text>
                ) : null}
              </View>
              {picked ? <SymbolView {...symbolProps("checkmark.circle")} size={24} tintColor={colors.primary} /> : null}
            </Pressable>
          );
        }}
      />
      <View className="border-t-hairline border-border bg-background" style={{ paddingTop: space.stack, paddingBottom: insets.bottom + space.stack }}>
        <View style={{ ...readable, paddingHorizontal: space.margin, gap: space.stack }}>
          {group ? (
            <Input accessibilityLabel="Group name" placeholder="Group name" value={groupName} onChangeText={setGroupName} maxLength={80} />
          ) : null}
          {problem ? (
            <Text className="text-destructive" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
          <Button disabled={busy || chosen.length === 0} onPress={() => void (adding ? add() : create())}>
            {adding ? (busy ? "Adding…" : "Add to group") : busy ? "Starting…" : group ? "Create group" : "Start chat"}
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
