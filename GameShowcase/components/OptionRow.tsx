import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, useColorScheme } from "react-native";

type OptionRowProps = {
    label: string;
    /** When the visible label needs more context read aloud. */
    accessibilityLabel?: string;
    selected: boolean;
    onPress: () => void;
    /** Drops the divider under the last row of a group. */
    last?: boolean;
};

/** A single-choice row, shared by every picker sheet. */
export default function OptionRow({ label, accessibilityLabel = label, selected, onPress, last = false }: OptionRowProps) {
    const isDark = useColorScheme() === "dark";

    return (
        <Pressable
            className={`min-h-[48px] flex-row items-center justify-between px-4 py-3 ${
                last ? "" : "border-b border-gray-200 dark:border-gray-800"
            } ${selected ? "bg-indigo-50 dark:bg-indigo-950" : "active:bg-gray-100 dark:active:bg-gray-800"}`}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected }}
        >
            <Text
                className={`flex-1 text-base ${
                    selected ? "font-semibold text-indigo-700 dark:text-indigo-300" : "text-gray-900 dark:text-white"
                }`}
            >
                {label}
            </Text>
            {selected ? <Ionicons name="checkmark" size={20} color={isDark ? "#a5b4fc" : "#4f46e5"} /> : null}
        </Pressable>
    );
}
