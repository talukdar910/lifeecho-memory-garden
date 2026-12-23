import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { readable } from "./layout";
import { fonts, space, useThemeColors } from "./theme";

/** Scroll content padding for a tab's root screen: the native tab bars inset iOS themselves. */
export function useTabContentStyle() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    ...readable,
    paddingHorizontal: space.margin,
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
    paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group,
  };
}

/** Native header for a pushed screen, in the app's colours and face. */
export function useHeaderOptions(title: string) {
  const colors = useThemeColors();
  return {
    headerShown: true,
    title,
    headerBackTitle: "Back",
    headerShadowVisible: false,
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.foreground, fontFamily: fonts.display, fontSize: 21 },
    ...(Platform.OS === "web" ? { headerStyle: { backgroundColor: colors.background } } : {}),
  };
}
