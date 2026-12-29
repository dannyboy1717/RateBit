import { Pressable, Text, View } from "react-native";

import { BAR_TEXT_MAX_SCALE } from "@/constants/type";

type SheetHeaderProps = {
    title: string;
    onDone: () => void;
    /** Optional leading action, such as Clear or Reset. */
    actionLabel?: string;
    onAction?: () => void;
    actionDisabled?: boolean;
};

export default function SheetHeader({ title, onDone, actionLabel, onAction, actionDisabled }: SheetHeaderProps) {
    return (
        <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-2 dark:border-gray-800">
            <View className="min-w-[64px] items-start">
                {actionLabel ? (
                    <Pressable
                        className="min-h-[44px] justify-center"
                        onPress={onAction}
                        disabled={actionDisabled}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: actionDisabled }}
                    >
                        <Text
                            maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                            className={`text-base ${
                                actionDisabled ? "text-gray-400 dark:text-gray-600" : "text-indigo-600 dark:text-indigo-400"
                            }`}
                        >
                            {actionLabel}
                        </Text>
                    </Pressable>
                ) : null}
            </View>

            <Text
                    className="text-lg font-semibold text-gray-900 dark:text-white"
                    accessibilityRole="header"
                    maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                >
                {title}
            </Text>

            <View className="min-w-[64px] items-end">
                <Pressable className="min-h-[44px] justify-center" onPress={onDone} accessibilityRole="button">
                    <Text
                        className="text-base font-semibold text-indigo-600 dark:text-indigo-400"
                        maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                    >
                        Done
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
