import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ListMessage } from "@/components/list-states";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type GetMyProfileOutput } from "@/lib/api.gen";
import { getMyProfile } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { forgetThisPhone } from "@/lib/push";
import { signOut } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function ProfileScreen() {
  const contentStyle = useTabContentStyle();
  const colors = useThemeColors();
  const [profile, setProfile] = useState<GetMyProfileOutput | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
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
    { label: "Messages", onPress: () => router.push("/messages"), destructive: false },
    { label: "Edit profile", onPress: () => router.push("/edit-profile"), destructive: false },
    { label: "Legacy contacts", onPress: () => router.push("/legacy-contacts"), destructive: false },
    { label: "Blocked members", onPress: () => router.push("/blocked"), destructive: false },
    { label: "Privacy", onPress: () => router.push("/privacy"), destructive: false },
    { label: "Sign out", onPress: () => void forgetThisPhone().catch(() => undefined).then(signOut), destructive: false },
    { label: "Delete account", onPress: () => router.push("/delete-account"), destructive: true },
  ];

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={contentStyle}>
      <Text variant="title" accessibilityRole="header">
        Profile
      </Text>
      {profile ? (
        <View className="mt-group items-center gap-stack">
          <Avatar url={profile.avatarUrl} name={name} size={104} />
          <Text variant="title" className="mt-stack text-center">
            {name}
          </Text>
          <View className="flex-row items-center gap-stack">
            <View className={profile.archived ? "h-[10px] w-[10px] rounded-full bg-muted-foreground" : "h-[10px] w-[10px] rounded-full bg-[#34d399]"} />
            <Text variant="caption">{profile.archived ? "Remembered" : "Alive & active"}</Text>
          </View>
          <Text variant="caption" className="text-center">
            {[countryName(profile.country), profile.memberSince ? `Member since ${formatDate(profile.memberSince)}` : ""].filter(Boolean).join(" · ")}
          </Text>
          {profile.bio ? <Text className="mt-stack text-center">{profile.bio}</Text> : null}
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
        <ListMessage title="Your profile didn't load" detail="Check your connection and try again." action={{ label: "Try again", onPress: () => void load() }} />
      ) : (
        <View className="mt-group items-center gap-item" accessibilityLabel="Loading">
          <View className="h-[104px] w-[104px] rounded-full bg-muted" />
          <View className="h-[22px] w-[180px] rounded-control bg-muted" />
        </View>
      )}

      <View className="mt-pause">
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
    </ScrollView>
  );
}
