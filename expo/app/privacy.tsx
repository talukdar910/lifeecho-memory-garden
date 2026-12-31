import { Stack } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getAppLinks } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { space } from "@/lib/theme";

const sections = [
  {
    title: "What Atternis Life keeps",
    body: "Your account details (name, email address, date of birth, country and profile photo) and the memories you add: their text, photos, videos and audio, with the visibility you choose for each.",
  },
  {
    title: "Who can see your memories",
    body: "Only me: you alone. Legacy: the contacts you designate, and only after your passing is formally verified. Public: other members, until you make the memory private again or delete it.",
  },
  {
    title: "Likes, comments, reports and blocks",
    body: "Likes and comments you leave on public memories are kept with those memories. Reports go to the Atternis Life team. Members you block are known only to you.",
  },
  {
    title: "Messages and notifications",
    body: "Messages are kept so the members of a chat can read them, and only they can. A reported message can be read by the Atternis Life team. If you turn on notifications, a notification identifier for this phone is kept until you sign out or delete your account.",
  },
  {
    title: "Deleting your account",
    body: "You can delete your account from your profile. Sign-in ends and your Only me and Public memories, likes, comments and sent messages are removed. Memories you marked Legacy are kept for your designated contacts.",
  },
];

export default function PrivacyScreen() {
  const header = useHeaderOptions("Privacy");
  const [problem, setProblem] = useState("");
  const openPolicy = async () => {
    setProblem("");
    try {
      const { privacyUrl } = await getAppLinks();
      await Linking.openURL(privacyUrl);
    } catch {
      setProblem("The policy didn't open. Check your connection and try again.");
    }
  };
  return (
    <>
      <Stack.Screen options={header} />
      <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, padding: space.margin, gap: space.group }}>
        {sections.map((section) => (
          <View key={section.title} className="gap-stack">
            <Text variant="subtitle">{section.title}</Text>
            <Text className="text-muted-foreground">{section.body}</Text>
          </View>
        ))}
        <View className="gap-stack">
          <Button variant="tinted" onPress={() => void openPolicy()}>
            Read the full privacy policy
          </Button>
          {problem ? (
            <Text className="text-destructive" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </>
  );
}
