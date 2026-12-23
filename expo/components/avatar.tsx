import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initials } from "@/lib/format";

/** A person's photo, or their initials on the stone ground. */
export function Avatar({ url, name, size = 44 }: { url: string | null; name: string; size?: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (url) {
    return <Image source={{ uri: url }} style={shape} contentFit="cover" transition={200} accessibilityLabel={name} />;
  }
  return (
    <View className="items-center justify-center bg-secondary" style={shape} accessibilityLabel={name}>
      <Text face="display" className="text-primary" style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
