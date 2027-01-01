import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";

const emblem = require("../assets/icon.png");

/** The logo and name that open a main screen, as on the website. */
export function AppBrand() {
  return (
    <View className="flex-row items-center gap-item" accessibilityRole="header" accessibilityLabel="Atternis Life">
      <Image source={emblem} style={{ width: 40, height: 40, borderRadius: 10 }} contentFit="cover" />
      <Text face="display" className="flex-1 text-[26px] leading-[32px]" numberOfLines={1}>
        Atternis{" "}
        <Text face="display" className="text-[26px] leading-[32px] text-primary">
          Life
        </Text>
      </Text>
    </View>
  );
}

/** The founder and copyright line that closes a screen, as at the foot of the website. */
export function SiteCredit() {
  return (
    <View className="items-center gap-inline border-t-hairline border-border pt-inset">
      <Text face="display" className="text-[20px] leading-[26px]">
        Atternis Life
      </Text>
      <Text face="italic" className="text-center text-[16px] leading-[22px] text-muted-foreground">
        Your Life. Your Emotions. Your Legacy.
      </Text>
      <Text variant="caption" className="mt-inline text-center">
        {`© ${new Date().getFullYear()} Atternis Life`}
      </Text>
      <Text variant="caption" className="text-center">
        Founded by Talukdar Mustofa Aazeen
      </Text>
    </View>
  );
}
