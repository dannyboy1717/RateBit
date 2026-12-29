import { Pressable, Text, View } from "react-native";

import type { GameStatus } from "@/app/types/supabase";
import { GAME_STATUSES } from "@/constants/status";

export interface StatusPickerProps {
    onSelectedChange: (status: GameStatus) => void;
    selected: GameStatus;
}

/**
 * Chips wrap rather than scroll: in a horizontal scroller the last four
 * statuses sat off the edge of the screen with nothing to suggest they existed.
 */
export default function StatusPicker({ onSelectedChange, selected }: StatusPickerProps) {
    return (
        <View className="mb-4">
            <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">Status</Text>
            <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
                {GAME_STATUSES.map((status) => {
                    const isSelected = selected === status;

                    return (
                        <Pressable
                            key={status}
                            className={`min-h-[44px] justify-center rounded-full border px-4 ${
                                isSelected
                                    ? "border-indigo-600 bg-indigo-600"
                                    : "border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
                            }`}
                            onPress={() => onSelectedChange(status)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: isSelected }}
                        >
                            <Text className={`text-base font-medium ${isSelected ? "text-white" : "text-gray-800 dark:text-gray-200"}`}>
                                {status}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
