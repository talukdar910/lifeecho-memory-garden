import type { Ref } from "react";
import { TextInput, type TextInputInstance, type TextInputProps } from "react-native";

import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface InputProps extends TextInputProps {
  className?: string;
  ref?: Ref<TextInputInstance>;
}

export function Input({ className, ref, style, ...props }: InputProps) {
  const colors = useThemeColors();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.mutedForeground}
      className={cn("min-h-[48px] rounded-control bg-input px-4 py-3 text-[18px] text-foreground", className)}
      style={[{ fontFamily: fonts.regular }, style]}
      {...props}
    />
  );
}
