import { router, Stack } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { CountryField } from "@/components/country-field";
import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { register } from "@/lib/account";
import { readable } from "@/lib/layout";
import { useHeaderOptions } from "@/lib/screen";
import { signupProblem, toDateOnly } from "@/lib/signup-rules";
import { space } from "@/lib/theme";

export default function SignUpScreen() {
  const header = useHeaderOptions("Create account");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birth, setBirth] = useState(() => new Date(1990, 0, 1));
  const [birthChosen, setBirthChosen] = useState(false);
  const [country, setCountry] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [confirm, setConfirm] = useState(false);

  const submit = async () => {
    const input = { fullName, email, password, dateOfBirth: birthChosen ? toDateOnly(birth) : "", country };
    const invalid = signupProblem(input);
    if (invalid) return setProblem(invalid);
    setBusy(true);
    setProblem("");
    try {
      if ((await register(input)) === "signed-in") router.replace("/");
      else setConfirm(true);
    } catch (error) {
      const taken = error instanceof Error && /already|registered|exists/i.test(error.message);
      setProblem(
        taken
          ? "An account with this email already exists. Sign in instead."
          : "Your account wasn't created. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (confirm) {
    return (
      <>
        <Stack.Screen options={header} />
        <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}>
          <Text variant="subtitle">Confirm your email</Text>
          <Text className="text-muted-foreground">
            {`We sent a link to ${email.trim().toLowerCase()}. Open it to confirm your address, then sign in here.`}
          </Text>
          <Button onPress={() => router.replace("/sign-in")}>Go to sign in</Button>
        </ScrollView>
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={header} />
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.inset }}
      >
        <View className="gap-stack">
          <Text variant="caption">Full name</Text>
          <Input
            accessibilityLabel="Full name"
            value={fullName}
            onChangeText={setFullName}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            maxLength={120}
          />
        </View>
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
          />
        </View>
        <View className="gap-stack">
          <Text variant="caption">Password</Text>
          <Input
            accessibilityLabel="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <Text variant="caption">At least 8 characters.</Text>
        </View>
        <DateField
          label="Date of birth"
          value={birth}
          onChange={(date) => {
            setBirth(date);
            setBirthChosen(true);
          }}
        />
        <View className="gap-stack">
          <Text variant="caption">Country</Text>
          <CountryField value={country} onChange={setCountry} />
        </View>
        {problem ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : null}
        <Button disabled={busy} onPress={() => void submit()}>
          {busy ? "Creating your account…" : "Create account"}
        </Button>
        <Button variant="ghost" disabled={busy} onPress={() => router.replace("/sign-in")}>
          I already have an account
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
