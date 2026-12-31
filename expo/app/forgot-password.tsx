import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { sendPasswordReset } from "@/lib/account";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { isEmail } from "@/lib/signup-rules";
import { space } from "@/lib/theme";

export default function ForgotPasswordScreen() {
  const header = useHeaderOptions("Forgot password");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState(false);

  const send = async () => {
    if (!isEmail(email)) return setProblem("Enter the email address you registered with.");
    setBusy(true);
    setProblem("");
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch {
      setProblem("The email wasn't sent. Check your connection and try again.");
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
        {sent ? (
          <>
            <Text variant="subtitle">Check your email</Text>
            <Text className="text-muted-foreground">
              {`If ${email.trim().toLowerCase()} has an Atternis Life account, a link to choose a new password is on its way.`}
            </Text>
            <Button onPress={() => router.back()}>Back to sign in</Button>
          </>
        ) : (
          <>
            <Text className="text-muted-foreground">We'll email you a link to choose a new password.</Text>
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
                returnKeyType="send"
                onSubmitEditing={() => void send()}
              />
            </View>
            {problem ? (
              <Text className="text-destructive" accessibilityLiveRegion="polite">
                {problem}
              </Text>
            ) : null}
            <Button disabled={busy} onPress={() => void send()}>
              {busy ? "Sending…" : "Email me a link"}
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
