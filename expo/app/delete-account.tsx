import { router, Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteMyAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { supabase } from "@/integrations/supabase/client";
import { space } from "@/lib/theme";

const effects = [
  "You can no longer sign in, here or on the website.",
  "Your Only me and Public memories are removed, with their photos, videos and audio.",
  "Your likes, comments and contributions to memorials are removed.",
  "Memories you marked Legacy are kept for your designated contacts.",
];

export default function DeleteAccountScreen() {
  const header = useHeaderOptions("Delete account");
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const remove = async () => {
    setBusy(true);
    setProblem("");
    try {
      await deleteMyAccount();
      // The account no longer exists, so only this phone's saved sign-in is cleared.
      await supabase.auth.signOut({ scope: "local" });
      toast.show({ message: "Your account was deleted" });
      router.replace("/welcome");
    } catch {
      setProblem("Your account wasn't deleted. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={header} />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}>
        <Text variant="subtitle">This cannot be undone</Text>
        <View className="gap-item">
          {effects.map((line) => (
            <Text key={line} className="text-muted-foreground">
              {line}
            </Text>
          ))}
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <Button variant="destructive" className="mt-inset" disabled={busy} onPress={() => void remove()}>
          {busy ? "Deleting…" : "Delete my account permanently"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.back()}>
          Keep my account
        </Button>
      </ScrollView>
    </>
  );
}
