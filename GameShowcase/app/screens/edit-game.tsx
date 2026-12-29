import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";

import GameForm, { type GameFormValues, type MatchParams } from "@/components/game-form";
import { NO_RATING } from "@/components/rating-picker";
import GlassButton from "@/components/ui/GlassButton";
import { useGames } from "@/hooks/useGames";
import { useToast } from "@/hooks/useToast";

import type { Game } from "../types/supabase";

function toFormValues(game: Game): GameFormValues {
    return {
        name: game.Name ?? "",
        developer: game["Developer/Publisher"] ?? "",
        platform: game.Platform ?? "",
        status: game.Status ?? "Plan to Play",
        rating: game.Rating ?? NO_RATING,
        started: game.Started ?? undefined,
        finished: game.Finished ?? undefined,
        playtime: game.Playtime ?? "",
        bought: game.Bought ?? undefined,
        cost: game.Cost ?? "",
        comments: game.Comments ?? "",
        igdbId: game.IgdbId,
        coverUrl: game.CoverUrl,
    };
}

export default function EditGameScreen() {
    // The match fields arrive when screens/search-game returns here. They update
    // the form but aren't stored until Save.
    const { id, ...match } = useLocalSearchParams<{ id: string } & MatchParams>();
    const { getGameById, updateGame, loadingGames } = useGames();
    const { showToast } = useToast();
    const game = getGameById(Number(id));

    if (!game) {
        return (
            <View className="flex-1 items-center justify-center bg-gray-100 px-8 dark:bg-gray-950">
                {loadingGames ? (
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
        <GameForm
            title="Edit game"
            initialValues={toFormValues(game)}
            match={match}
            returnTo="edit"
            gameId={id}
            onSubmit={(row) => updateGame(game.id, row)}
            onSaved={(name) => {
                router.back();
                showToast(`${name} updated`);
            }}
        />
    );
}
