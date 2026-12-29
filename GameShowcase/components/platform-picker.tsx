"use client";

import { COMMON_PLATFORMS, searchIgdbPlatforms } from "@/app/lib/igdb";
import { GamePlatform } from "@/app/types/supabase";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, useColorScheme, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import OptionRow from "@/components/OptionRow";
import SheetHeader from "@/components/SheetHeader";

const DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 2;

type PlatformPickerProps = {
  selected: GamePlatform;
  onSelectedChange: (platform: GamePlatform) => void;
  /** Platforms the matched game came out on, offered as one-tap choices. */
  suggestions?: GamePlatform[];
};

const MAX_SUGGESTIONS = 8;

/**
 * Platform chooser backed by IGDB's platform list.
 *
 * The app used to ship a fixed list of 15, so anything else — N64, GameCube,
 * Dreamcast, Android, VR — was unrecordable. IGDB tracks ~200, and free-text
 * entry covers the rest, since a personal library shouldn't be bounded by
 * someone else's catalogue.
 */
export default function PlatformPicker({ selected, onSelectedChange, suggestions }: PlatformPickerProps) {
  const isDark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);

  // Responses can land out of order; ignore anything but the newest.
  const latestRequestId = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < MIN_QUERY_LENGTH) {
      latestRequestId.current += 1;
      // Clearing stale results is the point here; the extra render is cheap.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
      setSearching(false);
      setFailed(false);
      return;
    }

    setSearching(true);

    const timer = setTimeout(async () => {
      const requestId = ++latestRequestId.current;
      const names = await searchIgdbPlatforms(trimmed);

      if (requestId !== latestRequestId.current) {
        return;
      }

      setResults(names ?? []);
      setFailed(names === null);
      setSearching(false);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  function choose(platform: GamePlatform) {
    onSelectedChange(platform);
    setOpen(false);
    setQuery("");
  }

  const trimmed = query.trim();
  const searched = trimmed.length >= MIN_QUERY_LENGTH;
  const options = searched ? results : COMMON_PLATFORMS;

  // Offer the raw text whenever IGDB has no exact match for it, so a platform
  // IGDB doesn't carry is still recordable.
  const showFreeText =
    trimmed.length > 0 &&
    !options.some((option) => option.toLowerCase() === trimmed.toLowerCase());

  return (
    <View className="mb-4">
      <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">Platform</Text>

      {suggestions ? (
        <View className="mb-2 flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {suggestions.slice(0, MAX_SUGGESTIONS).map((platform) => {
            const isSelected = selected === platform;

            return (
              <Pressable
                key={platform}
                className={`min-h-[44px] justify-center rounded-full border px-4 ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-600"
                    : "border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
                }`}
                onPress={() => onSelectedChange(platform)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
              >
                <Text className={`text-base font-medium ${isSelected ? "text-white" : "text-gray-800 dark:text-gray-200"}`}>
                  {platform}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        className="min-h-[48px] flex-row items-center justify-between rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Platform: ${selected || "none selected"}`}
      >
        <Text className={`flex-1 text-base ${selected ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}>
          {selected || (suggestions ? "Another platform" : "Not set")}
        </Text>
        <Ionicons name="chevron-down" size={18} color={isDark ? "#9ca3af" : "#6b7280"} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["left", "right"]}>
          <SheetHeader
            title="Platform"
            onDone={() => setOpen(false)}
            actionLabel="Clear"
            onAction={() => choose("")}
            actionDisabled={!selected}
          />

          <View className="px-5 pt-4">
            <TextInput
              className="min-h-[48px] rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              style={{ fontSize: 16 }}
              value={query}
              onChangeText={setQuery}
              placeholder="Search platforms"
              placeholderTextColor={isDark ? "#9ca3af" : "#6b7280"}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
              accessibilityLabel="Search platforms"
            />
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 16 }}
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          >
            {searching ? (
              <View className="items-center py-8">
                <ActivityIndicator size="small" color="#6366f1" accessibilityLabel="Searching" />
              </View>
            ) : options.length > 0 ? (
              <View className="mb-4 overflow-hidden rounded-xl bg-white dark:bg-gray-900">
                {options.map((platform, index) => (
                  <OptionRow
                    key={platform}
                    label={platform}
                    selected={selected === platform}
                    onPress={() => choose(platform)}
                    last={index === options.length - 1}
                  />
                ))}
              </View>
            ) : (
              <Text className="py-6 text-center text-base text-gray-600 dark:text-gray-400">
                {failed ? "Search isn't working right now" : "No matches found"}
              </Text>
            )}

            {showFreeText && !searching ? (
              <Pressable
                className="mb-8 rounded-lg border border-dashed border-gray-400 p-4 dark:border-gray-600"
                onPress={() => choose(trimmed)}
                accessibilityRole="button"
              >
                <Text className="text-base font-semibold text-indigo-600 dark:text-indigo-400">Use &quot;{trimmed}&quot;</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
