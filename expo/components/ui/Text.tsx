import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { fonts } from "@/lib/theme";
import { cn } from "@/lib/utils";

type Face = keyof typeof fonts;

interface TextProps extends RNTextProps {
  variant?: "default" | "title" | "subtitle" | "caption";
  /** Cormorant Garamond face; each variant has its own default. */
  face?: Face;
}

const variantStyles = {
  default: "text-[18px] leading-[25px] text-foreground",
  title: "text-[30px] leading-[36px] text-foreground",
  subtitle: "text-[22px] leading-[28px] text-foreground",
  caption: "text-[15px] leading-[20px] text-muted-foreground",
};

const variantFace: Record<NonNullable<TextProps["variant"]>, Face> = {
  default: "regular",
  title: "display",
  subtitle: "display",
  caption: "regular",
};

export function Text({ variant = "default", face, className, style, ...props }: TextProps) {
  return (
    <RNText
      className={cn(variantStyles[variant], className)}
      style={[{ fontFamily: fonts[face ?? variantFace[variant]] }, style]}
      {...props}
    />
  );
}
