import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { COUNTRIES, countryName } from "@/lib/countries";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

/** Shows the chosen country and opens a searchable list to change it. */
export function CountryField({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const matches = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    return wanted ? COUNTRIES.filter((country) => country.name.toLowerCase().includes(wanted)) : COUNTRIES;
  }, [search]);
  const close = () => {
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `Country: ${countryName(value)}` : "Choose country"}
        className="min-h-[48px] flex-row items-center justify-between rounded-control bg-input px-4 active:opacity-80"
        onPress={() => setOpen(true)}
      >
        <Text className={value ? "flex-1 text-foreground" : "flex-1 text-muted-foreground"} numberOfLines={1}>
          {value ? countryName(value) : "Choose country"}
        </Text>
        <SymbolView {...symbolProps("chevron.down")} size={18} tintColor={colors.mutedForeground} />
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View className="flex-1 bg-background" style={{ paddingTop: insets.top + space.inset }}>
            <View style={{ ...readable, paddingHorizontal: space.margin, gap: space.item }}>
              <View className="flex-row items-center justify-between">
                <Text variant="subtitle" accessibilityRole="header" className="flex-1">
                  Your country
                </Text>
                <Button variant="ghost" onPress={close}>
                  Cancel
                </Button>
              </View>
              <Input
                accessibilityLabel="Search countries"
                placeholder="Search"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="search"
              />
            </View>
            <FlatList
              className="flex-1"
              data={matches}
              keyExtractor={(country) => country.code}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
              ListEmptyComponent={<Text className="py-inset text-muted-foreground">No country matches that name.</Text>}
              renderItem={({ item, index }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.code === value }}
                  className={`min-h-[48px] flex-row items-center justify-between active:opacity-70 ${index > 0 ? "border-t-hairline border-border" : ""}`}
                  onPress={() => {
                    onChange(item.code);
                    close();
                  }}
                >
                  <Text className="flex-1" numberOfLines={1}>
                    {item.name}
                  </Text>
                  {item.code === value ? <SymbolView {...symbolProps("checkmark")} size={18} tintColor={colors.primary} /> : null}
                </Pressable>
              )}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
