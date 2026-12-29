import type { GameStatus } from "@/app/types/supabase";

/** Every play status, in the order the pickers and filters list them. */
export const GAME_STATUSES: GameStatus[] = [
    "Plan to Play",
    "Started",
    "Finished",
    "Completed",
    "Continuous",
    "Paused",
    "Dropped",
];

type StatusTone = { container: string; text: string };

const UNKNOWN_TONE: StatusTone = {
    container: "bg-gray-200 dark:bg-gray-800",
    text: "text-gray-700 dark:text-gray-300",
};

/**
 * One colour per status, shared by the library and the details screen so the
 * same status never appears in two colours. Every pair clears 4.5:1.
 */
const STATUS_TONES: Record<GameStatus, StatusTone> = {
    "Plan to Play": { container: "bg-indigo-100 dark:bg-indigo-950", text: "text-indigo-800 dark:text-indigo-300" },
    Started: { container: "bg-blue-100 dark:bg-blue-950", text: "text-blue-800 dark:text-blue-300" },
    Finished: { container: "bg-green-100 dark:bg-green-950", text: "text-green-800 dark:text-green-300" },
    Completed: { container: "bg-amber-100 dark:bg-amber-950", text: "text-amber-900 dark:text-amber-300" },
    Continuous: { container: "bg-teal-100 dark:bg-teal-950", text: "text-teal-800 dark:text-teal-300" },
    Paused: { container: "bg-gray-200 dark:bg-gray-800", text: "text-gray-700 dark:text-gray-300" },
    Dropped: { container: "bg-red-100 dark:bg-red-950", text: "text-red-800 dark:text-red-300" },
};

export function getStatusTone(status: string | null): StatusTone {
    return STATUS_TONES[status as GameStatus] ?? UNKNOWN_TONE;
}
