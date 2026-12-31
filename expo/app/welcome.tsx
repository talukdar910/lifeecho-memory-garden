import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { fonts, space } from "@/lib/theme";
import { useSignedIn } from "@/lib/use-signed-in";

const promises = [
  { title: "Stories, photos, videos and voices", detail: "Every memory of a life, kept in one place." },
  { title: "Private until you decide", detail: "Only you see a memory until you share it." },
  { title: "Kept for those who come after", detail: "A Memory Archive for the people you love." },
] as const;

/** Opening screen: the emblem, the name and what Atternis Life keeps. */
export default function OpeningScreen() {
  const insets = useSafeAreaInsets();
  const signedIn = useSignedIn();
  if (signedIn === "yes") return <Redirect href="/" />;
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        ...readable,
        flexGrow: 1,
        paddingTop: insets.top + space.pause,
        paddingBottom: insets.bottom + space.group,
        paddingHorizontal: space.margin,
      }}
    >
      <View className="items-center">
        <Image
          source={require("../assets/emblem.png")}
          style={{ width: 168, height: 168 }}
          contentFit="contain"
          accessibilityLabel="Atternis Life emblem: a gold letter A crossed by a heartbeat line"
        />
        <Text
          accessibilityRole="header"
          className="mt-group text-center text-foreground"
          style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, letterSpacing: 0.5 }}
        >
          Atternis <Text className="text-primary" style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52 }}>Life</Text>
        </Text>
        <Text
          className="mt-stack text-center text-muted-foreground"
          style={{ fontFamily: fonts.italic, fontSize: 20, lineHeight: 26 }}
        >
          Your Life. Your Emotions. Your Legacy.
        </Text>
      </View>

      <View className="mt-pause">
        {promises.map((p, i) => (
          <View key={p.title} className={i > 0 ? "border-t-hairline border-border py-inset" : "py-inset"}>
            <Text className="text-foreground" style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 28 }}>
              {p.title}
            </Text>
            <Text className="mt-inline text-muted-foreground" style={{ fontFamily: fonts.regular, fontSize: 17, lineHeight: 24 }}>
              {p.detail}
            </Text>
          </View>
        ))}
      </View>

      <View className="flex-1" />
      <Button className="mt-group" onPress={() => router.push("/sign-up")}>
        Create account
      </Button>
      <Button variant="tinted" className="mt-item" onPress={() => router.push("/sign-in")}>
        Sign in
      </Button>
      <Text
        className="mt-inset text-center text-muted-foreground"
        style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 }}
      >
        Founded by Talukdar Mustofa Aazeen
      </Text>
    </ScrollView>
  );
}
