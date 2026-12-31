import { Stack } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";

import { ListMessage, ListSkeleton } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addLegacyContact, ApiError, listLegacyContacts, removeLegacyContact, type ListLegacyContactsOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { isEmail } from "@/lib/signup-rules";
import { space } from "@/lib/theme";

type Contact = ListLegacyContactsOutput["contacts"][number];

const messageOf = (body: unknown): string | null => {
  if (body && typeof body === "object" && "error" in body && typeof body.error === "string") return body.error;
  if (body && typeof body === "object" && "message" in body && typeof body.message === "string") return body.message;
  return null;
};

/** The people who may open this member's Legacy memories after a verified passing. */
export default function LegacyContactsScreen() {
  const header = useHeaderOptions("Legacy contacts");
  const toast = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const load = useCallback(async () => {
    try {
      setContacts((await listLegacyContacts()).contacts);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async () => {
    if (!isEmail(email)) return setProblem("Please enter a valid email address.");
    setBusy(true);
    setProblem("");
    try {
      const trimmed = name.trim();
      const contact = await addLegacyContact({ email: email.trim(), ...(trimmed ? { name: trimmed } : {}) });
      setContacts((current) => [...current, contact]);
      setName("");
      setEmail("");
      toast.show({ message: "Legacy contact added" });
    } catch (error) {
      const said = error instanceof ApiError && error.status === 400 ? messageOf(error.body) : null;
      setProblem(said ?? "This contact wasn't added. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (contact: Contact) => {
    setContacts((current) => current.filter((c) => c.id !== contact.id));
    try {
      await removeLegacyContact({ id: contact.id });
      toast.show({
        message: `${contact.name ?? contact.email} removed`,
        action: {
          label: "Undo",
          onPress: () =>
            void addLegacyContact({ email: contact.email, ...(contact.name ? { name: contact.name } : {}) })
              .then((restored) => setContacts((current) => [...current, restored]))
              .catch(() => toast.show({ message: "The contact wasn't restored." })),
        },
      });
    } catch {
      setContacts((current) => [...current, contact]);
      toast.show({ message: "The contact wasn't removed. Try again." });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <FlatList
        className="flex-1 bg-background"
        data={contacts}
        keyExtractor={(contact) => contact.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.item }}
        ListHeaderComponent={
          <View className="mb-inset gap-inset">
            <Text className="text-muted-foreground">
              Only these people can open your Legacy memories, and only after your passing is formally verified.
            </Text>
            <View className="gap-stack">
              <Text variant="caption">Their name</Text>
              <Input accessibilityLabel="Their name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={120} />
            </View>
            <View className="gap-stack">
              <Text variant="caption">Their email</Text>
              <Input
                accessibilityLabel="Their email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />
            </View>
            {problem ? (
              <Text className="text-destructive" accessibilityLiveRegion="polite">
                {problem}
              </Text>
            ) : null}
            <Button disabled={busy} onPress={() => void add()}>
              {busy ? "Adding…" : "Add legacy contact"}
            </Button>
          </View>
        }
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton rows={2} />
          ) : status === "error" ? (
            <ListMessage
              title="Your contacts didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : (
            <ListMessage title="No legacy contacts yet" detail="Add the people you trust with your Legacy memories." />
          )
        }
        renderItem={({ item }) => (
          <View className="min-h-[52px] flex-row items-center gap-item">
            <View className="flex-1">
              <Text numberOfLines={1}>{item.name ?? item.email}</Text>
              {item.name ? (
                <Text variant="caption" numberOfLines={1}>
                  {item.email}
                </Text>
              ) : null}
            </View>
            <Button variant="tinted" accessibilityLabel={`Remove ${item.name ?? item.email}`} onPress={() => void remove(item)}>
              Remove
            </Button>
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
