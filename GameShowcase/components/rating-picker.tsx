import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, useColorScheme, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import OptionRow from "@/components/OptionRow";
import SheetHeader from "@/components/SheetHeader";
import StarRating from "@/components/StarRating";

export interface RatingPickerProps {
    onValueChange: (rating: number) => void;
    value: number;
}

/** Matches the sentinel the game form uses for "not rated yet". */
export const NO_RATING = -1;

const RATINGS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

/**
 * A dropdown rather than a row of chips: ten 40px circles overflow every phone
 * width, so 10 — the rating people most want to give — sat off the edge of a
 * horizontal scroller with nothing to suggest it was there.
 *
 * Highest first, because that's the end of the scale in demand.
 */
export default function RatingPicker({ value, onValueChange }: RatingPickerProps) {
    const insets = useSafeAreaInsets();
    const [open, setOpen] = useState(false);
    const isDark = useColorScheme() === "dark";
    const hasRating = value > 0;

    function select(rating: number) {
        onValueChange(rating);
        setOpen(false);
    }

    return (
        <View className="mb-4">
            <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">Rating</Text>

            <Pressable
                className="min-h-[48px] flex-row items-center justify-between rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
                onPress={() => setOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={hasRating ? `Rating: ${value} out of 10` : "Rating: not rated"}
            >
                {hasRating ? (
                    <StarRating rating={value} size={18} showValue />
                ) : (
                    <Text className="text-base text-gray-500 dark:text-gray-400">Not rated</Text>
                )}
                <Ionicons name="chevron-down" size={18} color={isDark ? "#9ca3af" : "#6b7280"} />
            </Pressable>

            <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
                <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["left", "right"]}>
                    <SheetHeader
                        title="Rating"
                        onDone={() => setOpen(false)}
                        actionLabel="Clear"
                        onAction={() => select(NO_RATING)}
                        actionDisabled={!hasRating}
                    />

                    <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}>
                        <View className="mb-6 overflow-hidden rounded-xl bg-white dark:bg-gray-900">
                            {RATINGS.map((rating, index) => (
                                <OptionRow
                                    key={rating}
                                    label={String(rating)}
                                    accessibilityLabel={`${rating} out of 10`}
                                    selected={value === rating}
                                    onPress={() => select(rating)}
                                    last={index === RATINGS.length - 1}
                                />
                            ))}
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </View>
    );
}
