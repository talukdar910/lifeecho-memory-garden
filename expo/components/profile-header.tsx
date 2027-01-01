import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient as SvgGradient, Polygon, Stop } from "react-native-svg";

import { Avatar } from "@/components/avatar";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

// The same world map as the website's profile; it is part of the design and the same for every member.
const cover = require("../assets/profile-cover.webp");
const COVER_HEIGHT = 288;
export const PORTRAIT = 168;

/** The gold V-shaped line that closes the top of a profile, as on the website. */
export function ProfileAccent() {
  const colors = useThemeColors();
  // Unique per drawing: two profiles can be open at once, and a shared name loses the gradient.
  const id = `accent${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width="100%" height={36} viewBox="0 0 400 40" preserveAspectRatio="none" accessibilityElementsHidden importantForAccessibility="no">
      <Defs>
        <SvgGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0} />
          <Stop offset="0.5" stopColor={colors.primary} stopOpacity={1} />
          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
        </SvgGradient>
      </Defs>
      <Polygon points="0,2 200,30 400,2 200,38" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Green while the member is alive, dark once an admin has verified their passing. */
export function StatusPill({ archived }: { archived: boolean }) {
  return (
    <View
      className={`min-h-[32px] flex-row items-center gap-stack rounded-full border-hairline px-[14px] ${
        archived ? "border-border bg-card" : "border-[#34d399]/50 bg-[#34d399]/10"
      }`}
    >
      <View className={`h-[10px] w-[10px] rounded-full ${archived ? "bg-muted-foreground" : "bg-[#34d399]"}`} />
      <Text className={`text-[16px] leading-[20px] ${archived ? "text-muted-foreground" : "text-[#34d399]"}`}>
        {archived ? "Remembered" : "Alive & active"}
      </Text>
    </View>
  );
}

interface ProfileHeaderProps {
  name: string;
  avatarUrl: string | null;
  archived: boolean;
  /** Space above the content: the status bar on a tab, a small gap under a native header. */
  paddingTop: number;
  /** A row above the picture, such as the Edit Profile button. */
  top?: ReactNode;
  /** Sits on the lower right of the picture, such as the camera button. */
  badge?: ReactNode;
  /** One quiet line under the status, such as country and member since. */
  meta?: string;
}

/** The top of a profile: world map, ringed picture, name, status and the gold accent. */
export function ProfileHeader({ name, avatarUrl, archived, paddingTop, top, badge, meta }: ProfileHeaderProps) {
  const colors = useThemeColors();
  return (
    <View>
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: COVER_HEIGHT }}>
        <Image source={cover} style={[StyleSheet.absoluteFill, { opacity: 0.6 }]} contentFit="cover" />
        <LinearGradient colors={["transparent", "transparent", colors.background]} style={StyleSheet.absoluteFill} />
      </View>
      <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop }} className="items-center">
        {top}
        <View className="mt-stack">
          <View className="rounded-full border-2 border-primary bg-card p-[3px]">
            <Avatar url={avatarUrl} name={name} size={PORTRAIT} />
          </View>
          {badge ? <View style={{ position: "absolute", right: 0, bottom: 0 }}>{badge}</View> : null}
        </View>
        <Text face="display" accessibilityRole="header" className="mt-inset text-center text-[36px] leading-[44px] text-primary">
          {name}
        </Text>
        <View className="mt-stack">
          <StatusPill archived={archived} />
        </View>
        {meta ? (
          <Text variant="caption" className="mt-item text-center">
            {meta}
          </Text>
        ) : null}
        <View className="mt-inset w-full">
          <ProfileAccent />
        </View>
      </View>
    </View>
  );
}
