import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function SignInScreen() {
  const header = useHeaderOptions("Sign in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const submit = async () => {
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setProblem("Enter the email address you registered with.");
    if (!password) return setProblem("Enter your password.");
    setBusy(true);
    setProblem("");
    try {
      await signIn(address, password);
      router.replace("/");
    } catch {
      setProblem("That email and password don't match an Atternis Life account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        <Text className="text-muted-foreground">Use the same email and password as on the Atternis Life website.</Text>
        <View className="gap-stack">
          <Text variant="caption">Email</Text>
          <Input
            accessibilityLabel="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
        </View>
        <View className="gap-stack">
          <Text variant="caption">Password</Text>
          <Input
            accessibilityLabel="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={() => void submit()}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.push("/forgot-password")}>
          Forgot password?
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.replace("/sign-up")}>
          Create an account
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
