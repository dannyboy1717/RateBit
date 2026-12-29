const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Parses a stored YYYY-MM-DD as a local calendar day.
 *
 * `new Date("2023-02-22")` means midnight UTC, which displays as 21 February
 * anywhere west of Greenwich. Returns null for anything that isn't a real date,
 * including free text saved before the form had a date picker.
 */
export function parseDay(value: string | null | undefined): Date | null {
    const match = value ? ISO_DAY.exec(value) : null;

    if (!match) {
        return null;
    }

    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    // Noon, so a daylight-saving shift can't push it onto a neighbouring day.
    const date = new Date(year, month - 1, day, 12);

    return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** The storage format: YYYY-MM-DD in the user's own time zone. */
export function toDayString(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${date.getFullYear()}-${month}-${day}`;
}

/** Localised for display. Text that isn't a date is shown as it was saved. */
export function formatDay(value: string | null | undefined): string {
    const date = parseDay(value);

    return date ? date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : (value ?? "");
}
