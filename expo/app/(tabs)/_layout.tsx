import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { View } from "react-native";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useSignedIn } from "@/lib/use-signed-in";

// One bottom bar on iPhone, Android and Quick view: the floating bar the website uses, instead of each system's own.
export default function TabsLayout() {
  const signedIn = useSignedIn();
  const colors = useThemeColors();
  if (signedIn === "loading") return <View className="flex-1 bg-background" />;
  if (signedIn === "no") return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
