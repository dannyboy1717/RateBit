import GameCover from "@/components/GameCover";
import IgdbCredit from "@/components/IgdbCredit";
import StarRating from "@/components/StarRating";
import StatusBadge from "@/components/StatusBadge";
import GlassButton from "@/components/ui/GlassButton";
import { formatDay } from "@/constants/dates";
import { useGames } from "@/hooks/useGames";
import { useToast } from "@/hooks/useToast";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

type Row = { label: string; value: string | null };

/** Lists only the rows that have something to say; nothing at all if none do. */
function InfoSection({ title, rows }: { title: string; rows: Row[] }) {
    const filled = rows.filter((row) => row.value);

    if (filled.length === 0) {
        return null;
    }

    return (
        <View className="mb-4 rounded-xl bg-white px-4 pb-1 pt-4 dark:bg-gray-900">
            <Text className="mb-1 text-lg font-semibold text-gray-900 dark:text-white" accessibilityRole="header">
                {title}
            </Text>
            {filled.map((row, index) => (
                <View
                    key={row.label}
                    className={`flex-row justify-between py-3 ${index > 0 ? "border-t border-gray-200 dark:border-gray-800" : ""}`}
                    accessible
                    accessibilityLabel={`${row.label}: ${row.value}`}
                >
                    <Text className="mr-4 text-base text-gray-600 dark:text-gray-400">{row.label}</Text>
                    <Text className="flex-1 text-right text-base font-medium text-gray-900 dark:text-white">{row.value}</Text>
                </View>
            ))}
        </View>
    );
}

export default function GameDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const insets = useSafeAreaInsets();
    const [deleting, setDeleting] = useState(false);

    // Reads from shared state, so edits and deletes made elsewhere are already
    // reflected here — no refetch on focus needed.
    const { getGameById, deleteGame, loadingGames } = useGames();
    const { showToast } = useToast();
    const game = getGameById(Number(id));

    function confirmDeleteGame() {
        if (!game || deleting) {
            return;
        }

        Alert.alert(`Delete ${game.Name || "this game"}?`, "This can't be undone.", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                    void performDelete();
                },
            },
        ]);
    }

    async function performDelete() {
        if (!game) {
            return;
        }

        // Captured up front: deleteGame removes the row from shared state, so
        // `game` is already undefined by the time the await resolves.
        const deletedName = game.Name || "Game";
        const deletedId = game.id;

        try {
            setDeleting(true);
            await deleteGame(deletedId);

            router.back();
            showToast(`${deletedName} deleted`);
        } catch (err) {
            console.warn("Deleting game failed:", err);
            setDeleting(false);
            Alert.alert("Couldn't delete the game", "Check your connection and try again.");
        }
    }

    if (!game) {
        return (
            <View className="flex-1 items-center justify-center bg-gray-100 px-8 dark:bg-gray-950">
                {loadingGames || deleting ? (
                    <ActivityIndicator size="large" color="#6366f1" accessibilityLabel="Loading game" />
                ) : (
                    <>
                        <Text className="mb-4 text-center text-lg font-semibold text-gray-900 dark:text-white">
                            This game is no longer in your library.
                        </Text>
                        <GlassButton label="Back" onPress={() => router.back()} />
                    </>
                )}
            </View>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["top", "left", "right"]}>
            <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
                <GlassButton label="Back" onPress={() => router.back()} />
                <GlassButton label="Edit" onPress={() => router.push(`/screens/edit-game?id=${game.id}`)} />
            </View>

            <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 24 }}>
                <View className="mb-6 flex-row">
                    <GameCover uri={game.CoverUrl} width={120} radius={10} />

                    <View className="ml-4 flex-1 justify-center">
                        <Text className="text-2xl font-bold text-gray-900 dark:text-white" accessibilityRole="header">
                            {game.Name || "Untitled game"}
                        </Text>
                        {game["Developer/Publisher"] ? (
                            <Text className="mt-1 text-base text-gray-600 dark:text-gray-400">{game["Developer/Publisher"]}</Text>
                        ) : null}
                        <View className="mt-3 items-start gap-3">
                            <StatusBadge status={game.Status} />
                            {game.Rating ? <StarRating rating={game.Rating} size={18} showValue /> : null}
                        </View>
                    </View>
                </View>

                <InfoSection
                    title="Your copy"
                    rows={[
                        { label: "Platform", value: game.Platform },
                        { label: "Bought", value: formatDay(game.Bought) },
                        { label: "Cost", value: game.Cost },
                    ]}
                />

                <InfoSection
                    title="Progress"
                    rows={[
                        { label: "Started", value: formatDay(game.Started) },
                        { label: "Finished", value: formatDay(game.Finished) },
                        { label: "Playtime", value: game.Playtime },
                    ]}
                />

                {game.Comments ? (
                    <View className="mb-4 rounded-xl bg-white p-4 dark:bg-gray-900">
                        <Text className="mb-2 text-lg font-semibold text-gray-900 dark:text-white" accessibilityRole="header">
                            Notes
                        </Text>
                        <Text className="text-base leading-6 text-gray-800 dark:text-gray-200" selectable>
                            {game.Comments}
                        </Text>
                    </View>
                ) : null}

                {/* Quiet and last: deleting is rare and permanent, so it shouldn't
                    compete with Edit. */}
                <Pressable
                    className="mt-2 min-h-[48px] items-center justify-center rounded-xl bg-white active:bg-gray-200 dark:bg-gray-900 dark:active:bg-gray-800"
                    onPress={confirmDeleteGame}
                    disabled={deleting}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: deleting }}
                >
                    <Text className="text-base font-medium text-red-700 dark:text-red-400">{deleting ? "Deleting..." : "Delete game"}</Text>
                </Pressable>

                <IgdbCredit className="mt-8" />
            </ScrollView>
        </SafeAreaView>
    );
}
