import type { BottomTabBarProps } from "expo-router/js-tabs";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { tabs } from "@/lib/tabs";
import { alpha, fonts, useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";
import { useUnreadTotal } from "@/lib/unread";

const BAR_HEIGHT = 64;
const BAR_GAP = 8;
const GLOW = 60;

/** Bottom space a tab screen's scroll content needs to clear the floating bar. */
export function useTabBarClearance(): number {
  return BAR_HEIGHT + BAR_GAP * 2 + useSafeAreaInsets().bottom;
}

/**
 * The app's bottom bar on every phone: a dark rounded plate floating over the content, the website's own line icons,
 * small capital labels, and a warm glow behind the place you are on.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const unread = useUnreadTotal();
  useToastClearance(BAR_HEIGHT + BAR_GAP);
  return (
    <>
      {/* Content fades into the ground beneath the bar, so a row never reads through it. */}
      <LinearGradient
        pointerEvents="none"
        colors={[alpha(colors.background, 0), colors.background]}
        locations={[0, 0.7]}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BAR_HEIGHT + BAR_GAP * 2 + insets.bottom + 28 }}
      />
      <View
        pointerEvents="box-none"
        style={{ position: "absolute", left: BAR_GAP, right: BAR_GAP, bottom: BAR_GAP + insets.bottom, alignItems: "center" }}
      >
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            width: "100%",
            maxWidth: 576,
            height: BAR_HEIGHT,
            paddingHorizontal: 2,
            borderRadius: 26,
            borderWidth: 1,
            borderColor: alpha(colors.foreground, 0.1),
            backgroundColor: alpha(colors.card, 0.95),
            boxShadow: `0 18px 36px -14px ${alpha(colors.background, 0.9)}`,
          }}
        >
          {state.routes.map((route) => {
            const tab = tabs.find((t) => t.name === route.name);
            if (!tab) return null;
            const { options } = descriptors[route.key];
            const focused = state.routes[state.index]?.key === route.key;
            // The Archive keeps its gold mark whether or not it is the place you are on.
            const tint = focused || tab.name === "archive" ? colors.primary : colors.mutedForeground;
            const badge = tab.name === "messages" && unread > 0 ? (unread > 99 ? "99+" : String(unread)) : null;
            const Icon = tab.icon;
            const onPress = () => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                aria-selected={focused}
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? (badge ? `${tab.title}, ${badge} unread` : tab.title)}
                onPress={onPress}
                className="active:opacity-70"
                style={{ flex: 1, minWidth: 0, minHeight: 44, alignItems: "center", justifyContent: "center", gap: 3 }}
              >
                <View style={{ width: 56, height: 32, alignItems: "center", justifyContent: "center" }}>
                  {focused ? (
                    <Svg width={GLOW} height={GLOW} style={{ position: "absolute" }} pointerEvents="none">
                      <Defs>
                        <RadialGradient id="tab-glow" cx="50%" cy="50%" r="50%">
                          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.42} />
                          <Stop offset="0.55" stopColor={colors.primary} stopOpacity={0.14} />
                          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
                        </RadialGradient>
                      </Defs>
                      <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#tab-glow)" />
                    </Svg>
                  ) : null}
                  <Icon size={tab.name === "archive" ? 25 : 30} color={tint} accent={colors.primary} />
                  {badge ? (
                    <View
                      style={{
                        position: "absolute",
                        top: -3,
                        right: 2,
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9,
                        paddingHorizontal: 5,
                        backgroundColor: colors.primary,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ color: colors.primaryForeground, fontFamily: fonts.display, fontSize: 12, lineHeight: 16 }}>{badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{ color: tint, fontFamily: fonts.display, fontSize: 10, lineHeight: 14, letterSpacing: 0.3, textTransform: "uppercase" }}
                >
                  {tab.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}
