import { Modal, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import type { GameStatus } from "@/app/types/supabase";
import OptionRow from "@/components/OptionRow";
import SheetHeader from "@/components/SheetHeader";
import { GAME_STATUSES } from "@/constants/status";

export type SortOption = "dateAdded" | "alphabetical" | "dateStarted" | "dateFinished" | "rating";
export type SortDirection = "asc" | "desc";

export type LibraryView = {
    sortBy: SortOption;
    direction: SortDirection;
    /** null shows every status. */
    status: GameStatus | null;
    /** null shows every platform. */
    platform: string | null;
};

/** Newest first, so a game just added is at the top rather than off the bottom. */
export const DEFAULT_VIEW: LibraryView = { sortBy: "dateAdded", direction: "desc", status: null, platform: null };

type SortDefinition = {
    value: SortOption;
    label: string;
    /** What each direction means for this sort, in plain words. */
    asc: string;
    desc: string;
    /** The direction people usually want, applied when the sort is picked. */
    initial: SortDirection;
};

const SORTS: SortDefinition[] = [
    { value: "dateAdded", label: "Date added", asc: "Oldest first", desc: "Newest first", initial: "desc" },
    { value: "alphabetical", label: "Name", asc: "A to Z", desc: "Z to A", initial: "asc" },
    { value: "dateStarted", label: "Date started", asc: "Oldest first", desc: "Newest first", initial: "desc" },
    { value: "dateFinished", label: "Date finished", asc: "Oldest first", desc: "Newest first", initial: "desc" },
    { value: "rating", label: "Rating", asc: "Lowest first", desc: "Highest first", initial: "desc" },
];

function getSort(sortBy: SortOption): SortDefinition {
    return SORTS.find((sort) => sort.value === sortBy) ?? SORTS[0];
}

/** What differs from the default view, shown beside the trigger button. Empty when nothing does. */
export function describeView({ sortBy, direction, status, platform }: LibraryView): string {
    const sort = getSort(sortBy);
    const isDefaultSort = sortBy === DEFAULT_VIEW.sortBy && direction === DEFAULT_VIEW.direction;

    return [isDefaultSort ? null : `${sort.label}, ${sort[direction].toLowerCase()}`, status, platform].filter(Boolean).join(" · ");
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View className="mb-6">
            <Text className="mb-2 px-1 text-sm font-semibold text-gray-600 dark:text-gray-400" accessibilityRole="header">
                {title}
            </Text>
            <View className="overflow-hidden rounded-xl bg-white dark:bg-gray-900">{children}</View>
        </View>
    );
}

type SortFilterSheetProps = {
    visible: boolean;
    onClose: () => void;
    view: LibraryView;
    onChange: (view: LibraryView) => void;
    /** Platforms present in the library. */
    platforms: string[];
};

export default function SortFilterSheet({ visible, onClose, view, onChange, platforms }: SortFilterSheetProps) {
    const insets = useSafeAreaInsets();
    const sort = getSort(view.sortBy);
    const isDefault = JSON.stringify(view) === JSON.stringify(DEFAULT_VIEW);

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["left", "right"]}>
                <SheetHeader
                    title="Sort and filter"
                    onDone={onClose}
                    actionLabel="Reset"
                    onAction={() => onChange(DEFAULT_VIEW)}
                    actionDisabled={isDefault}
                />

                <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}>
                    <Section title="Sort by">
                        {SORTS.map((option, index) => (
                            <OptionRow
                                key={option.value}
                                label={option.label}
                                selected={view.sortBy === option.value}
                                onPress={() => onChange({ ...view, sortBy: option.value, direction: option.initial })}
                                last={index === SORTS.length - 1}
                            />
                        ))}
                    </Section>

                    <Section title="Order">
                        <OptionRow
                            label={sort[sort.initial]}
                            selected={view.direction === sort.initial}
                            onPress={() => onChange({ ...view, direction: sort.initial })}
                        />
                        <OptionRow
                            label={sort[sort.initial === "asc" ? "desc" : "asc"]}
                            selected={view.direction !== sort.initial}
                            onPress={() => onChange({ ...view, direction: sort.initial === "asc" ? "desc" : "asc" })}
                            last
                        />
                    </Section>

                    <Section title="Status">
                        <OptionRow label="All statuses" selected={view.status === null} onPress={() => onChange({ ...view, status: null })} />
                        {GAME_STATUSES.map((status, index) => (
                            <OptionRow
                                key={status}
                                label={status}
                                selected={view.status === status}
                                onPress={() => onChange({ ...view, status })}
                                last={index === GAME_STATUSES.length - 1}
                            />
                        ))}
                    </Section>

                    {platforms.length > 0 ? (
                        <Section title="Platform">
                            <OptionRow
                                label="All platforms"
                                selected={view.platform === null}
                                onPress={() => onChange({ ...view, platform: null })}
                            />
                            {platforms.map((platform, index) => (
                                <OptionRow
                                    key={platform}
                                    label={platform}
                                    selected={view.platform === platform}
                                    onPress={() => onChange({ ...view, platform })}
                                    last={index === platforms.length - 1}
                                />
                            ))}
                        </Section>
                    ) : null}
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}
