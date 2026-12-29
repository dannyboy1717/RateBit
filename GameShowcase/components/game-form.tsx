import { router, usePreventRemove } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    useColorScheme,
    View,
    type KeyboardTypeOptions,
    type ScrollViewInstance,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import type { GamePlatform, GameStatus } from "@/app/types/supabase";
import GameCover from "@/components/GameCover";
import IgdbCredit from "@/components/IgdbCredit";
import DateField from "@/components/date-field";
import PlatformPicker from "@/components/platform-picker";
import RatingPicker, { NO_RATING } from "@/components/rating-picker";
import StatusPicker from "@/components/status-picker";
import GlassButton from "@/components/ui/GlassButton";
import { BAR_TEXT_MAX_SCALE } from "@/constants/type";
import type { NewGame } from "@/hooks/useGames";

/** The IGDB fields screens/search-game hands back as route params. */
export type MatchParams = {
    igdbId?: string;
    name?: string;
    developer?: string;
    coverUrl?: string;
    /** JSON array of IGDB platform names. */
    platforms?: string;
};

export type GameFormValues = {
    name: string;
    developer: string;
    platform: GamePlatform;
    status: GameStatus;
    rating: number;
    started: string | undefined;
    finished: string | undefined;
    playtime: string;
    bought: string | undefined;
    cost: string;
    comments: string;
    igdbId: number | null;
    coverUrl: string | null;
};

export const EMPTY_GAME: GameFormValues = {
    name: "",
    developer: "",
    platform: "",
    status: "Plan to Play",
    rating: NO_RATING,
    started: undefined,
    finished: undefined,
    playtime: "",
    bought: undefined,
    cost: "",
    comments: "",
    igdbId: null,
    coverUrl: null,
};

function parsePlatforms(raw: string | undefined): GamePlatform[] {
    if (!raw) {
        return [];
    }

    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
        return [];
    }
}

/**
 * Lays a match over existing values. The platform is filled in only when IGDB
 * lists exactly one: picking the first of several would quietly mislabel the
 * copy someone actually owns, so those are offered as choices instead.
 */
export function applyMatch(values: GameFormValues, match: MatchParams): GameFormValues {
    const platforms = parsePlatforms(match.platforms);

    return {
        ...values,
        name: match.name || values.name,
        developer: match.developer || values.developer,
        igdbId: match.igdbId ? Number(match.igdbId) : values.igdbId,
        coverUrl: match.igdbId ? match.coverUrl || null : values.coverUrl,
        platform: values.platform || (platforms.length === 1 ? platforms[0] : ""),
    };
}

function toRow(values: GameFormValues): NewGame {
    return {
        Name: values.name.trim(),
        "Developer/Publisher": values.developer.trim() || null,
        Platform: values.platform || null,
        Started: values.started?.trim() || null,
        Finished: values.finished?.trim() || null,
        Playtime: values.playtime.trim() || null,
        Rating: values.rating > 0 ? values.rating : null,
        Status: values.status,
        Bought: values.bought?.trim() || null,
        Cost: values.cost.trim() || null,
        Comments: values.comments.trim() || null,
        IgdbId: values.igdbId,
        CoverUrl: values.coverUrl,
    };
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
    return (
        <View className="mb-5 rounded-xl bg-white p-4 pb-0 dark:bg-gray-900">
            {title ? (
                <Text className="mb-3 text-lg font-semibold text-gray-900 dark:text-white" accessibilityRole="header">
                    {title}
                </Text>
            ) : null}
            {children}
        </View>
    );
}

type InputFieldProps = {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    multiline?: boolean;
    keyboardType?: KeyboardTypeOptions;
    error?: string;
    /** For a field its section heading already names. VoiceOver still reads it. */
    hideLabel?: boolean;
    onFocus?: () => void;
};

function InputField({
    label,
    value,
    onChangeText,
    placeholder,
    multiline = false,
    keyboardType = "default",
    error,
    hideLabel = false,
    onFocus,
}: InputFieldProps) {
    const isDark = useColorScheme() === "dark";

    return (
        <View className="mb-4">
            {hideLabel ? null : <Text className="mb-2 text-base font-medium text-gray-700 dark:text-gray-300">{label}</Text>}
            <TextInput
                className={`rounded-lg border bg-gray-50 px-4 py-3 text-gray-900 dark:bg-gray-800 dark:text-white ${
                    error ? "border-red-600 dark:border-red-400" : "border-gray-300 dark:border-gray-700"
                } ${multiline ? "min-h-[120px]" : "min-h-[48px]"}`}
                style={{ fontSize: 16 }}
                value={value}
                onChangeText={onChangeText}
                onFocus={onFocus}
                placeholder={placeholder}
                placeholderTextColor={isDark ? "#9ca3af" : "#6b7280"}
                multiline={multiline}
                textAlignVertical={multiline ? "top" : "center"}
                keyboardType={keyboardType}
                accessibilityLabel={label}
            />
            {error ? (
                <Text className="mt-1 text-sm text-red-700 dark:text-red-400" accessibilityLiveRegion="polite">
                    {error}
                </Text>
            ) : null}
        </View>
    );
}

type GameFormProps = {
    title: string;
    initialValues: GameFormValues;
    /** Latest match from search. A new igdbId updates the form in place. */
    match: MatchParams;
    /** Where search should deliver a match: this screen, still mounted. */
    returnTo: "add" | "edit";
    gameId?: string;
    /** Persists the row. Throwing keeps the form open with everything intact. */
    onSubmit: (row: NewGame) => Promise<void>;
    onSaved: (name: string) => void;
};

/** The one form behind both Add Game and Edit Game. */
export default function GameForm({ title, initialValues, match, returnTo, gameId, onSubmit, onSaved }: GameFormProps) {
    const insets = useSafeAreaInsets();
    const scrollRef = useRef<ScrollViewInstance>(null);

    const [initial] = useState(initialValues);
    const [values, setValues] = useState(initialValues);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [discarding, setDiscarding] = useState(false);
    const [nameError, setNameError] = useState<string | undefined>(undefined);

    function set<K extends keyof GameFormValues>(key: K, value: GameFormValues[K]) {
        setValues((current) => ({ ...current, [key]: value }));
    }

    // Search returns to this same mounted screen with new params, so the match
    // is merged into whatever has been typed rather than replacing it.
    const appliedMatchId = useRef(match.igdbId);

    useEffect(() => {
        if (!match.igdbId || match.igdbId === appliedMatchId.current) {
            return;
        }

        appliedMatchId.current = match.igdbId;
        setNameError(undefined);
        setValues((current) => applyMatch(current, match));
    }, [match]);

    const isDirty = JSON.stringify(values) !== JSON.stringify(initial);

    // Covers the Cancel button and the edge swipe alike.
    usePreventRemove(isDirty && !saved && !discarding, ({ repeat }) => {
        Alert.alert("Discard changes?", undefined, [
            { text: "Keep editing", style: "cancel" },
            {
                text: "Discard",
                style: "destructive",
                onPress: () => {
                    setDiscarding(true);
                    repeat();
                },
            },
        ]);
    });

    // Leaving waits a render for the guard above to lift.
    const savedName = values.name.trim();
    const onSavedRef = useRef(onSaved);

    useEffect(() => {
        onSavedRef.current = onSaved;
    }, [onSaved]);

    useEffect(() => {
        if (saved) {
            onSavedRef.current(savedName);
        }
    }, [saved, savedName]);

    async function save() {
        // Otherwise typing carries on into whichever field was last focused.
        Keyboard.dismiss();

        if (!values.name.trim()) {
            setNameError("Enter a name.");
            scrollRef.current?.scrollTo({ y: 0, animated: true });
            return;
        }

        setSaving(true);

        try {
            await onSubmit(toRow(values));
            setSaved(true);
        } catch (err) {
            console.warn("Saving game failed:", err);
            setSaving(false);
            Alert.alert("Couldn't save the game", "Check your connection and try again.");
        }
    }

    function openSearch() {
        router.push({
            pathname: "/screens/search-game",
            params: { returnTo, initialQuery: values.name, ...(gameId ? { editId: gameId } : {}) },
        });
    }

    const platformChoices = parsePlatforms(match.platforms);

    return (
        <SafeAreaView className="flex-1 bg-gray-100 dark:bg-gray-950" edges={["top", "left", "right"]}>
            {/* Pinned, so Save stays reachable from any point in the form. */}
            <View className="flex-row items-center px-4 pb-3 pt-2">
                <View className="flex-1 items-start">
                    <GlassButton label="Cancel" onPress={() => router.back()} disabled={saving} />
                </View>
                <Text
                    className="text-lg font-semibold text-gray-900 dark:text-white"
                    accessibilityRole="header"
                    maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                >
                    {title}
                </Text>
                <View className="flex-1 items-end">
                    <GlassButton
                        label="Save"
                        variant="primary"
                        onPress={save}
                        disabled={saving}
                        leading={saving ? <ActivityIndicator size="small" color="#ffffff" /> : undefined}
                    />
                </View>
            </View>

            <ScrollView
                // NativeWind drops refs on RN's function components, so this is
                // styled without className.
                cssInterop={false}
                ref={scrollRef}
                style={{ flex: 1 }}
                automaticallyAdjustKeyboardInsets
                keyboardDismissMode="interactive"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 24 }}
            >
                <Section>
                    <View className="mb-4 flex-row items-center">
                        <GameCover uri={values.coverUrl} width={60} radius={8} />
                        <Pressable className="ml-3 min-h-[44px] flex-1 justify-center" onPress={openSearch} accessibilityRole="button">
                            <Text className="text-base font-semibold text-indigo-600 dark:text-indigo-400">
                                {values.igdbId ? "Change match" : "Find on IGDB"}
                            </Text>
                        </Pressable>
                    </View>

                    <InputField
                        label="Name"
                        value={values.name}
                        onChangeText={(text) => {
                            set("name", text);
                            setNameError(undefined);
                        }}
                        error={nameError}
                    />
                    <InputField label="Developer or publisher" value={values.developer} onChangeText={(text) => set("developer", text)} />
                    <PlatformPicker
                        selected={values.platform}
                        onSelectedChange={(platform) => set("platform", platform)}
                        suggestions={platformChoices.length > 1 ? platformChoices : undefined}
                    />
                </Section>

                <Section title="Progress">
                    <StatusPicker selected={values.status} onSelectedChange={(status) => set("status", status)} />
                    <RatingPicker value={values.rating} onValueChange={(rating) => set("rating", rating)} />
                    <DateField label="Date started" value={values.started} onChange={(value) => set("started", value)} />
                    <DateField label="Date finished" value={values.finished} onChange={(value) => set("finished", value)} />
                    <InputField
                        label="Playtime"
                        value={values.playtime}
                        onChangeText={(text) => set("playtime", text)}
                        placeholder="e.g. 25 hours"
                    />
                </Section>

                <Section title="Purchase">
                    <DateField label="Date bought" value={values.bought} onChange={(value) => set("bought", value)} />
                    {/* Cost is free text ("$59.99", "Free"), which the decimal pad can't type. */}
                    <InputField
                        label="Cost"
                        value={values.cost}
                        onChangeText={(text) => set("cost", text)}
                        keyboardType="numbers-and-punctuation"
                    />
                </Section>

                <Section title="Notes">
                    <InputField
                        label="Notes"
                        hideLabel
                        value={values.comments}
                        onChangeText={(text) => set("comments", text)}
                        multiline
                        // iOS only lifts the first line above the keyboard. This is the
                        // last field, so the end of the form is the whole box.
                        onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 350)}
                    />
                </Section>

                <IgdbCredit className="mt-2" />
            </ScrollView>
        </SafeAreaView>
    );
}
