import GameCover from "@/components/GameCover";
import IgdbCredit from "@/components/IgdbCredit";
import GlassButton from "@/components/ui/GlassButton";
import { BAR_TEXT_MAX_SCALE } from "@/constants/type";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, useColorScheme, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { IgdbGame, mapIgdbPlatforms, searchIgdbGames } from "../lib/igdb";

const DEBOUNCE_MS = 350;
const MIN_QUERY_LENGTH = 2;

type SearchState = "idle" | "searching" | "done" | "failed";

export default function SearchGameScreen() {
    const insets = useSafeAreaInsets();
    const isDark = useColorScheme() === "dark";

    // returnTo is set when a form is already open underneath and wants a match
    // for it. Without it, picking a result starts a new entry.
    const { returnTo, editId, initialQuery } = useLocalSearchParams<{
        returnTo?: "add" | "edit";
        editId?: string;
        initialQuery?: string;
    }>();
    const isMatching = Boolean(returnTo);

    const [query, setQuery] = useState(initialQuery ?? "");
    const [results, setResults] = useState<IgdbGame[]>([]);
    const [state, setState] = useState<SearchState>("idle");
    const [attempt, setAttempt] = useState(0);

    // Responses can land out of order, so tag each request and ignore anything
    // that isn't the most recent one.
    const latestRequestId = useRef(0);

    useEffect(() => {
        const trimmed = query.trim();
        const requestId = ++latestRequestId.current;

        if (trimmed.length < MIN_QUERY_LENGTH) {
            // Clearing stale results is the point here; the extra render is cheap.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setResults([]);
            setState("idle");
            return;
        }

        setState("searching");

        const timer = setTimeout(async () => {
            const games = await searchIgdbGames(trimmed);

            if (requestId !== latestRequestId.current) {
                return;
            }

            setResults(games ?? []);
            setState(games ? "done" : "failed");
        }, DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [query, attempt]);

    function selectGame(game: IgdbGame) {
        const match = {
            igdbId: String(game.id),
            name: game.name,
            developer: game.developer ?? "",
            coverUrl: game.coverUrl ?? "",
            platforms: JSON.stringify(mapIgdbPlatforms(game.platforms)),
        };

        // dismissTo goes back to the form that's still mounted underneath, so
        // the match lands alongside anything already typed there.
        if (returnTo === "edit" && editId) {
            router.dismissTo({ pathname: "/screens/edit-game", params: { id: editId, ...match } });
        } else if (returnTo === "add") {
            router.dismissTo({ pathname: "/screens/add-game", params: match });
        } else {
            router.replace({ pathname: "/screens/add-game", params: match });
        }
    }

    function addManually() {
        router.replace({ pathname: "/screens/add-game", params: { name: query.trim() } });
    }

    const renderResult = ({ item }: { item: IgdbGame }) => {
        const byline = [item.developer, item.releaseYear].filter(Boolean).join(" · ");
        const platforms = item.platforms.join(", ");

        return (
            <Pressable
                className="mx-4 mb-2 flex-row items-center rounded-xl bg-white p-3 active:bg-gray-200 dark:bg-gray-900 dark:active:bg-gray-800"
                onPress={() => selectGame(item)}
                accessibilityRole="button"
                accessibilityLabel={[item.name, byline, platforms].filter(Boolean).join(", ")}
            >
                <GameCover uri={item.thumbUrl} width={52} />

                <View className="ml-3 flex-1">
                    <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={2}>
                        {item.name}
                    </Text>
                    {byline ? <Text className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">{byline}</Text> : null}
                    {platforms ? (
                        <Text className="mt-0.5 text-sm text-gray-600 dark:text-gray-400" numberOfLines={1}>
                            {platforms}
                        </Text>
                    ) : null}
                </View>
            </Pressable>
        );
    };

    /** Always reachable — IGDB doesn't know every game, and search can fail. */
    const manualRow = isMatching ? null : (
        <Pressable
            className="mx-4 mb-2 rounded-xl border border-dashed border-gray-400 p-4 active:bg-gray-200 dark:border-gray-600 dark:active:bg-gray-800"
            onPress={addManually}
            accessibilityRole="button"
        >
            <Text className="text-base font-semibold text-indigo-600 dark:text-indigo-400">
                {query.trim() ? `Add "${query.trim()}" manually` : "Add a game manually"}
            </Text>
        </Pressable>
    );

    function renderStatus() {
        // Results stay on screen while the next search runs, so typing doesn't
        // flash the list away on every letter.
        if (state === "searching" && results.length === 0) {
            return (
                <View className="items-center py-8">
                    <ActivityIndicator size="small" color="#6366f1" accessibilityLabel="Searching" />
                </View>
            );
        }

        if (state === "failed") {
            return (
                <View className="items-center px-8 py-8" accessibilityLiveRegion="polite">
                    <Text className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">Search isn&apos;t working right now</Text>
                    <Text className="mb-4 text-center text-base text-gray-600 dark:text-gray-400">
                        Check your connection.
                    </Text>
                    <GlassButton label="Try again" onPress={() => setAttempt((current) => current + 1)} />
                </View>
            );
        }

        if (state === "done" && results.length === 0) {
            return (
                <View className="items-center px-8 py-8" accessibilityLiveRegion="polite">
                    <Text className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">No matches found</Text>
                    <Text className="text-center text-base text-gray-600 dark:text-gray-400">
                        Try a shorter name or a different spelling.
                    </Text>
                </View>
            );
        }

        return null;
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["top", "left", "right"]}>
            <View className="flex-row items-center px-4 pb-3 pt-2">
                <View className="flex-1 items-start">
                    <GlassButton label="Cancel" onPress={() => router.back()} />
                </View>
                <Text
                    className="text-lg font-semibold text-gray-900 dark:text-white"
                    accessibilityRole="header"
                    maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                >
                    {isMatching ? "Find on IGDB" : "Add game"}
                </Text>
                <View className="flex-1" />
            </View>

            <View className="px-4 pb-3">
                <TextInput
                    className="min-h-[48px] rounded-xl bg-white px-4 py-3 text-gray-900 dark:bg-gray-900 dark:text-white"
                    style={{ fontSize: 16 }}
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search by name"
                    placeholderTextColor={isDark ? "#9ca3af" : "#6b7280"}
                    autoFocus
                    autoCorrect={false}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                    accessibilityLabel="Search by name"
                />
            </View>

            <FlatList
                data={results}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderResult}
                ListHeaderComponent={renderStatus() ?? undefined}
                ListFooterComponent={
                    <>
                        {manualRow}
                        <IgdbCredit className="mt-4" />
                    </>
                }
                automaticallyAdjustKeyboardInsets
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            />
        </SafeAreaView>
    );
}
