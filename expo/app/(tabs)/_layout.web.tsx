import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { accent, tabs } from "@/lib/tabs";
import { useSignedIn } from "@/lib/use-signed-in";

export default function TabsLayout() {
  const signedIn = useSignedIn();
  if (signedIn === "loading") return <View className="flex-1 bg-background" />;
  if (signedIn === "no") return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }} tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.md }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
