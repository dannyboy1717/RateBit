import IgdbCredit from "@/components/IgdbCredit";
import GlassButton from "@/components/ui/GlassButton";
import { useAuthSession } from "@/hooks/useAuthSession";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, useColorScheme, View, type TextInputInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { AuthError } from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

/** Supabase's own messages, put in terms of what to do next. */
function describeAuthError(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Wrong email or password.";
    case "email_not_confirmed":
      return "Open the link we emailed you to confirm your address, then sign in.";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with that email. Sign in instead.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    // These say exactly which rule was broken.
    case "weak_password":
    case "validation_failed":
    case "email_address_invalid":
      return error.message;
    default:
      return "Something went wrong. Check your connection and try again.";
  }
}

export default function AccountTab() {
  const isDark = useColorScheme() === "dark";
  const passwordRef = useRef<TextInputInstance>(null);
  const [mode, setMode] = useState<"signIn" | "create">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const { user, loading: initialLoading } = useAuthSession();

  const isCreating = mode === "create";

  function switchMode() {
    setMode(isCreating ? "signIn" : "create");
    setError("");
  }

  async function submit() {
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const credentials = { email: email.trim(), password };
      const { data, error: authError } = isCreating
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);

      if (authError) {
        setError(describeAuthError(authError));
        return;
      }

      setPassword("");

      // With email confirmation disabled, signUp returns a session and the auth
      // listener signs the user straight in — telling them to check their inbox
      // would be wrong. A null session means confirmation really is pending.
      if (!data.session) {
        setMode("signIn");
        Alert.alert("Check your email", `We've sent a link to ${credentials.email}. Open it, then sign in here.`);
        return;
      }

      setEmail("");
      router.dismissTo("/games");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.warn("Sign out failed:", error.message);
      Alert.alert("Couldn't sign out", "Check your connection and try again.");
    }
  }

  /**
   * Two confirmations, because this is irreversible and the button sits
   * directly below Sign Out.
   */
  function confirmDeleteAccount() {
    Alert.alert(
      "Delete your account?",
      "This permanently deletes your account and every game in your library. It cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          style: "destructive",
          onPress: () =>
            Alert.alert("Are you sure?", "Your library will be permanently erased.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete my account", style: "destructive", onPress: () => void deleteAccount() },
            ]),
        },
      ]
    );
  }

  async function deleteAccount() {
    setDeleting(true);

    try {
      const { data, error: functionError } = await supabase.functions.invoke<{ error?: string }>("delete-account");

      if (functionError || data?.error) {
        throw new Error(data?.error || functionError?.message || "Could not delete your account.");
      }

      // The account is gone, so the stored session is now invalid — clear it
      // locally so the app doesn't keep trying to use it.
      await supabase.auth.signOut();
      Alert.alert("Account deleted", "Your account and library have been permanently removed.");
    } catch (err) {
      console.warn("Deleting account failed:", err);
      Alert.alert("Couldn't delete your account", "Check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  }

  if (initialLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100 dark:bg-gray-950">
        <ActivityIndicator size="large" color="#6366f1" accessibilityLabel="Loading" />
      </View>
    );
  }

  if (user) {
    const details = [
      { label: "Email", value: user.email ?? "" },
      // Only worth a row when there's something left to do.
      ...(user.email_confirmed_at ? [] : [{ label: "Status", value: "Email not confirmed" }]),
    ];

    return (
      <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["top", "left", "right"]}>
        <View className="flex-row px-4 pb-3 pt-2">
          <GlassButton label="Back" onPress={() => router.dismissTo("/games")} />
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
          <Text className="mb-4 text-3xl font-bold text-gray-900 dark:text-white" accessibilityRole="header">
            Account
          </Text>

          <View className="mb-6 rounded-xl bg-white px-4 dark:bg-gray-900">
            {details.map((row, index) => (
              <View
                key={row.label}
                className={`flex-row justify-between py-3 ${index > 0 ? "border-t border-gray-200 dark:border-gray-800" : ""}`}
              >
                <Text className="mr-4 text-base text-gray-600 dark:text-gray-400">{row.label}</Text>
                <Text className="flex-1 text-right text-base text-gray-900 dark:text-white" selectable>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          <Pressable
            className="min-h-[48px] items-center justify-center rounded-xl bg-white active:bg-gray-200 dark:bg-gray-900 dark:active:bg-gray-800"
            onPress={signOut}
            disabled={deleting}
            accessibilityRole="button"
          >
            <Text className="text-base font-semibold text-indigo-600 dark:text-indigo-400">Sign out</Text>
          </Pressable>

          {/* Set well apart from Sign out — irreversible, so it shouldn't invite
              a stray tap. */}
          <Pressable
            className="mt-10 min-h-[48px] items-center justify-center"
            onPress={confirmDeleteAccount}
            disabled={deleting}
            accessibilityRole="button"
            accessibilityLabel="Delete account permanently"
          >
            {deleting ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#dc2626" />
                <Text className="ml-2 text-base text-red-700 dark:text-red-400">Deleting...</Text>
              </View>
            ) : (
              <Text className="text-base text-red-700 dark:text-red-400">Delete account</Text>
            )}
          </Pressable>

          <IgdbCredit className="mt-8" />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const inputClass =
    "min-h-[48px] rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 24 }}
      >
        <View className="mb-8 items-center">
          <Image
            source={require("@/assets/images/icon.png")}
            style={{ width: 72, height: 72, borderRadius: 16, marginBottom: 16 }}
            accessible={false}
          />
          <Text className="text-3xl font-bold text-gray-900 dark:text-white" accessibilityRole="header">
            {isCreating ? "Create account" : "Sign in"}
          </Text>
        </View>

        {error ? (
          <View
            className="mb-4 rounded-lg border border-red-300 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950"
            accessibilityLiveRegion="polite"
          >
            <Text className="text-base text-red-800 dark:text-red-300">{error}</Text>
          </View>
        ) : null}

        <View className="mb-4">
          <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">Email</Text>
          <TextInput
            className={inputClass}
            style={{ fontSize: 16 }}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setError("");
            }}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!loading}
            accessibilityLabel="Email"
          />
        </View>

        <View className="mb-6">
          <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">Password</Text>
          <TextInput
            // NativeWind drops refs on RN's function components, and Email's
            // "next" key needs this one — so it's styled without className.
            cssInterop={false}
            ref={passwordRef}
            style={{
              minHeight: 48,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: isDark ? "#374151" : "#d1d5db",
              backgroundColor: isDark ? "#111827" : "#ffffff",
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 16,
              color: isDark ? "#ffffff" : "#111827",
            }}
            secureTextEntry
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError("");
            }}
            textContentType={isCreating ? "newPassword" : "password"}
            autoComplete={isCreating ? "new-password" : "current-password"}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            editable={!loading}
            accessibilityLabel="Password"
          />
        </View>

        <Pressable
          className={`min-h-[50px] flex-row items-center justify-center rounded-lg bg-indigo-600 active:bg-indigo-700 ${loading ? "opacity-70" : ""}`}
          onPress={() => void submit()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
        >
          {loading ? <ActivityIndicator color="white" size="small" style={{ marginRight: 8 }} /> : null}
          <Text className="text-base font-semibold text-white">{isCreating ? "Create account" : "Sign in"}</Text>
        </Pressable>

        <Pressable
          className="mt-3 min-h-[48px] flex-row items-center justify-center"
          onPress={switchMode}
          disabled={loading}
          accessibilityRole="button"
        >
          <Text className="text-base font-semibold text-indigo-600 dark:text-indigo-400">
            {isCreating ? "Sign in instead" : "Create an account"}
          </Text>
        </Pressable>

        <IgdbCredit className="mt-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
