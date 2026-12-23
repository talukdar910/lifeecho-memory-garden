import { Pressable, type PressableProps } from "react-native";

import { cn } from "@/lib/utils";

import { Text } from "./Text";

interface ButtonProps extends PressableProps {
  // Use tinted for secondary actions, not outline.
  variant?: "default" | "tinted" | "ghost" | "destructive";
  children: string;
}

const baseStyles = "min-h-[48px] items-center justify-center rounded-control px-4 py-3";

const variantStyles = {
  default: "bg-primary active:bg-primary/90",
  tinted: "bg-primary/15 active:bg-primary/20",
  ghost: "active:bg-secondary",
  destructive: "bg-destructive active:bg-destructive/90",
};

const textVariantStyles = {
  default: "text-primary-foreground",
  tinted: "text-primary",
  ghost: "text-primary",
  destructive: "text-destructive-foreground",
};

export function Button({ variant = "default", children, className, disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      className={cn(baseStyles, variantStyles[variant], disabled ? "opacity-50" : "", className)}
      {...props}
    >
      <Text face="display" className={cn("text-[19px] leading-[24px]", textVariantStyles[variant])}>
        {children}
      </Text>
    </Pressable>
  );
}
