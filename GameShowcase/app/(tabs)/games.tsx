import AccountButton from "@/components/AccountButton";
import AddGameButton from "@/components/AddGameButton";
import GameCover from "@/components/GameCover";
import IgdbCredit from "@/components/IgdbCredit";
import StarRating from "@/components/StarRating";
import StatusBadge from "@/components/StatusBadge";
import SortFilterSheet, { DEFAULT_VIEW, describeView, type LibraryView } from "@/components/sort-filter-sheet";
import GlassButton from "@/components/ui/GlassButton";
import { parseDay } from "@/constants/dates";
import { useAds } from "@/hooks/useAds";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useGames } from "@/hooks/useGames";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, useRouter } from "expo-router";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, TextInput, useColorScheme, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { BannerAd, BannerAdSize, useForeground } from "react-native-google-mobile-ads";
import { AD_UNITS } from "../lib/ads";
import { Game } from "../types/supabase";

/** Sort key for a game, or null when it has none. */
function sortValue(game: Game, sortBy: LibraryView["sortBy"]): number | string | null {
    switch (sortBy) {
        case "alphabetical":
            return game.Name;
        case "dateStarted":
            return parseDay(game.Started)?.getTime() ?? null;
        case "dateFinished":
            return parseDay(game.Finished)?.getTime() ?? null;
        case "rating":
            return game.Rating;
        default:
            return game.id;
    }
}

function getDisplayedGames(games: Game[], view: LibraryView, query: string): Game[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);

    const matching = games.filter((game) => {
        if (view.status && game.Status !== view.status) {
            return false;
        }

        if (view.platform && game.Platform !== view.platform) {
            return false;
        }

        const text = [game.Name, game["Developer/Publisher"], game.Platform].join(" ").toLowerCase();
        return terms.every((term) => text.includes(term));
    });

    return matching.sort((a, b) => {
        const left = sortValue(a, view.sortBy);
        const right = sortValue(b, view.sortBy);

        // Games with no value go last whichever way the list runs, so sorting by
        // rating never opens on a screen of unrated games.
        if (left === null || right === null) {
            return left === right ? b.id - a.id : left === null ? 1 : -1;
        }

        const comparison =
            typeof left === "string" || typeof right === "string" ? String(left).localeCompare(String(right)) : left - right;

        return (view.direction === "asc" ? comparison : -comparison) || b.id - a.id;
    });
}

function GameRow({ game, onPress }: { game: Game; onPress: () => void }) {
    const developer = game["Developer/Publisher"];

    return (
        <Pressable
            className="mx-4 mb-2 flex-row rounded-xl bg-white p-3 active:bg-gray-200 dark:bg-gray-900 dark:active:bg-gray-800"
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={[
                game.Name || "Untitled game",
                game.Platform,
                developer,
                game.Status,
                game.Rating ? `rated ${game.Rating} out of 10` : null,
            ]
                .filter(Boolean)
                .join(", ")}
        >
            <GameCover uri={game.CoverUrl} width={60} />

            <View className="ml-3 flex-1 justify-center">
                <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={2}>
                    {game.Name || "Untitled game"}
                </Text>
                {game.Platform || developer ? (
                    <Text className="mt-0.5 text-sm text-gray-600 dark:text-gray-400" numberOfLines={1}>
                        {game.Platform || developer}
                    </Text>
                ) : null}
                <View className="mt-2 flex-row flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusBadge status={game.Status} />
                    {game.Rating ? <StarRating rating={game.Rating} /> : null}
                </View>
            </View>
        </Pressable>
    );
}

/** The frame every state of this screen shares, so account is always reachable. */
function LibraryFrame({ children, count }: { children: ReactNode; count?: string }) {
    return (
        <SafeAreaView edges={["top", "left", "right"]} className="flex-1 bg-gray-100 dark:bg-gray-950">
            <View className="flex-row items-center justify-between px-4 pb-2 pt-2">
                <View className="flex-1 flex-row items-baseline">
                    <Text className="text-3xl font-bold text-gray-900 dark:text-white" accessibilityRole="header">
                        Library
                    </Text>
                    {count ? <Text className="ml-2 text-base text-gray-600 dark:text-gray-400">{count}</Text> : null}
                </View>
                <AccountButton />
            </View>
            {children}
        </SafeAreaView>
    );
}

export default function GamesTab() {
    const insets = useSafeAreaInsets();
    const isDark = useColorScheme() === "dark";
    const [sheetOpen, setSheetOpen] = useState(false);
    const [view, setView] = useState<LibraryView>(DEFAULT_VIEW);
    const [query, setQuery] = useState("");
    const [refreshing, setRefreshing] = useState(false);
    const { user, loading: authLoading } = useAuthSession();
    const { games, loadingGames, error, fetchGames } = useGames();
    const { adsReady } = useAds();
    const router = useRouter();

    // Measured from the ad itself rather than assumed — adaptive banner height
    // varies by device width.
    const [bannerHeight, setBannerHeight] = useState(0);
    const bannerRef = useRef<BannerAd>(null);

    // iOS needs a manual refresh when the app returns to the foreground.
    useForeground(() => {
        bannerRef.current?.load();
    });

    const platforms = useMemo(
        () => Array.from(new Set(games.map((game) => game.Platform).filter((name): name is string => Boolean(name)))).sort(),
        [games]
    );

    const displayedGames = useMemo(() => getDisplayedGames(games, view, query), [games, view, query]);

    async function refresh() {
        setRefreshing(true);
        await fetchGames();
        setRefreshing(false);
    }

    function clearFilters() {
        setQuery("");
        setView((current) => ({ ...current, status: null, platform: null }));
    }

    if (!authLoading && !user) {
        return <Redirect href="/account" />;
    }

    // A failed refresh keeps showing the games already loaded.
    if (error && games.length === 0 && !loadingGames) {
        return (
            <LibraryFrame>
                <View className="flex-1 items-center justify-center px-8 pb-24">
                    <Text className="mb-2 text-center text-xl font-semibold text-gray-900 dark:text-white">
                        Couldn&apos;t load your library
                    </Text>
                    <Text className="mb-6 text-center text-base text-gray-600 dark:text-gray-400">
                        Check your connection.
                    </Text>
                    <GlassButton label="Try again" variant="primary" onPress={() => void fetchGames()} />
                </View>
            </LibraryFrame>
        );
    }

    if (authLoading || (loadingGames && games.length === 0)) {
        return (
            <LibraryFrame>
                <View className="flex-1 items-center justify-center pb-24">
                    <ActivityIndicator size="large" color="#6366f1" accessibilityLabel="Loading your library" />
                </View>
            </LibraryFrame>
        );
    }

    if (games.length === 0) {
        return (
            <LibraryFrame>
                <View className="flex-1 items-center justify-center px-8 pb-24">
                    <Text className="mb-6 text-center text-xl font-semibold text-gray-900 dark:text-white">No games yet</Text>
                    <GlassButton
                        label="Add your first game"
                        variant="primary"
                        leading={<Ionicons name="add" size={20} color="#ffffff" />}
                        onPress={() => router.push("/screens/search-game")}
                    />
                </View>
            </LibraryFrame>
        );
    }

    const viewSummary = describeView(view);
    const isNarrowed = displayedGames.length !== games.length;
    const count = isNarrowed ? `${displayedGames.length} of ${games.length}` : `${games.length}`;

    return (
        <LibraryFrame count={count}>
            <AddGameButton bottomOffset={bannerHeight ? bannerHeight + 16 : 0} />

            <View className="px-4 pb-2">
                <TextInput
                    className="min-h-[44px] rounded-xl bg-white px-4 py-2 text-gray-900 dark:bg-gray-900 dark:text-white"
                    style={{ fontSize: 16 }}
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search your library"
                    placeholderTextColor={isDark ? "#9ca3af" : "#6b7280"}
                    autoCorrect={false}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                    accessibilityLabel="Search your library"
                />
            </View>

            <View className="flex-row items-center px-4 pb-3">
                <GlassButton
                    label="Sort and filter"
                    leading={<Ionicons name="options-outline" size={18} color={isDark ? "#eef2ff" : "#1e1b4b"} />}
                    onPress={() => setSheetOpen(true)}
                />
                {viewSummary ? (
                    <Text className="ml-3 flex-1 text-sm text-gray-600 dark:text-gray-400" numberOfLines={2}>
                        {viewSummary}
                    </Text>
                ) : null}
            </View>

            <SortFilterSheet
                visible={sheetOpen}
                onClose={() => setSheetOpen(false)}
                view={view}
                onChange={setView}
                platforms={platforms}
            />

            <FlatList
                data={displayedGames}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => <GameRow game={item} onPress={() => router.push(`/screens/game-details?id=${item.id}`)} />}
                ListEmptyComponent={
                    <View className="items-center px-8 py-12">
                        <Text className="mb-5 text-lg font-semibold text-gray-900 dark:text-white">No matching games</Text>
                        <GlassButton label="Clear search and filters" onPress={clearFilters} />
                    </View>
                }
                ListFooterComponent={<IgdbCredit className="mt-6" />}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="#6366f1" />}
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: insets.bottom + 96 + bannerHeight }}
            />

            {/*
              Only on the populated list. The empty-library and error branches
              above stay ad-free — AdMob prohibits ads on screens with no
              content, and it keeps the first-run experience clean.
            */}
            {adsReady ? (
                <View
                    // Measured from real layout rather than onSizeChange, which
                    // only fires when the ad's size *changes* — an anchored
                    // banner that settles at one size may never emit it, leaving
                    // the Add game button sitting on top of the ad.
                    onLayout={(event) => setBannerHeight(event.nativeEvent.layout.height)}
                    style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom, alignItems: "center" }}
                >
                    <BannerAd
                        ref={bannerRef}
                        unitId={AD_UNITS.banner}
                        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
                        onAdFailedToLoad={() => setBannerHeight(0)}
                    />
                </View>
            ) : null}
        </LibraryFrame>
    );
}
