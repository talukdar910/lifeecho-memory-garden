import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Atternis Life: an engraved plaque by candlelight. Near-black stone, warm beige lettering, Cormorant Garamond.
export const palette = {
  light: {
    background: "#0b0a09",
    foreground: "#f3f0ea",
    card: "#151412",
    cardForeground: "#f3f0ea",
    primary: "#d6c29a",
    primaryForeground: "#171512",
    secondary: "#1e1c19",
    secondaryForeground: "#f3f0ea",
    muted: "#1e1c19",
    mutedForeground: "#b5a993",
    destructive: "#ff6b5e",
    destructiveForeground: "#1f0603",
    border: "#2e2a24",
    input: "#1e1c19",
  },
  dark: {
    background: "#0b0a09",
    foreground: "#f3f0ea",
    card: "#151412",
    cardForeground: "#f3f0ea",
    primary: "#d6c29a",
    primaryForeground: "#171512",
    secondary: "#1e1c19",
    secondaryForeground: "#f3f0ea",
    muted: "#1e1c19",
    mutedForeground: "#b5a993",
    destructive: "#ff6b5e",
    destructiveForeground: "#1f0603",
    border: "#2e2a24",
    input: "#1e1c19",
  },
} as const;

/** A palette colour at part strength, for lines, glows and see-through plates. */
export function alpha(hex: string, opacity: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${opacity})`;
}

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Cormorant Garamond faces loaded in app/_layout.tsx.
export const fonts = {
  regular: "CormorantGaramond_500Medium",
  italic: "CormorantGaramond_500Medium_Italic",
  display: "CormorantGaramond_600SemiBold",
} as const;
