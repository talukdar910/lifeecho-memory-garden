import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** The shape of a list while it loads. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View className="gap-group" accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} className="gap-item">
          <View className="flex-row items-center gap-item">
            <View className="h-[44px] w-[44px] rounded-full bg-muted" />
            <View className="h-[16px] w-[140px] rounded-control bg-muted" />
          </View>
          <View className="h-[18px] w-[75%] rounded-control bg-muted" />
          <View className="h-[14px] w-full rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );
}

/** One plain line about what is, or should be, here, with an optional way forward. */
export function ListMessage({ title, detail, action }: { title: string; detail?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="items-center gap-stack py-pause">
      <Text variant="subtitle" className="text-center">
        {title}
      </Text>
      {detail ? <Text className="text-center text-muted-foreground">{detail}</Text> : null}
      {action ? (
        <Button variant="tinted" className="mt-item" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}
