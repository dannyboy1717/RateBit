import { DatePicker, Host } from "@expo/ui/swift-ui";
import { datePickerStyle, tint } from "@expo/ui/swift-ui/modifiers";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Modal, Pressable, Text, useColorScheme, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import SheetHeader from "@/components/SheetHeader";
import { formatDay, parseDay, toDayString } from "@/constants/dates";

type DateFieldProps = {
    label: string;
    /** YYYY-MM-DD, or undefined when not set. */
    value: string | undefined;
    onChange: (value: string | undefined) => void;
};

export default function DateField({ label, value, onChange }: DateFieldProps) {
    const isDark = useColorScheme() === "dark";
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<Date>(() => new Date());

    function show() {
        setDraft(parseDay(value) ?? new Date());
        setOpen(true);
    }

    function commit() {
        onChange(toDayString(draft));
        setOpen(false);
    }

    function clear() {
        onChange(undefined);
        setOpen(false);
    }

    return (
        <View className="mb-4">
            <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">{label}</Text>

            <Pressable
                className="min-h-[48px] flex-row items-center justify-between rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
                onPress={show}
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${value ? formatDay(value) : "not set"}`}
            >
                <Text className={`text-base ${value ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}>
                    {value ? formatDay(value) : "Not set"}
                </Text>
                <Ionicons name="calendar-outline" size={18} color={isDark ? "#9ca3af" : "#6b7280"} />
            </Pressable>

            {/* Swiping the sheet away leaves the saved date alone; only Done commits. */}
            <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
                <SafeAreaView className="flex-1 bg-white dark:bg-gray-900" edges={["left", "right", "bottom"]}>
                    <SheetHeader title={label} onDone={commit} actionLabel="Clear" onAction={clear} actionDisabled={!value} />

                    <Host style={{ height: 380, marginHorizontal: 16, marginTop: 8 }} colorScheme={isDark ? "dark" : "light"}>
                        <DatePicker
                            selection={draft}
                            onDateChange={setDraft}
                            displayedComponents={["date"]}
                            modifiers={[datePickerStyle("graphical"), tint(isDark ? "#818cf8" : "#4f46e5")]}
                        />
                    </Host>
                </SafeAreaView>
            </Modal>
        </View>
    );
}
