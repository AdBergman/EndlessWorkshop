import { getCodexHeroStatLines } from "@/lib/codex/codexHeroStats";
import { parseCodexStructuredDescription } from "@/lib/codex/codexStructuredDescription";
import type { CodexEntry } from "@/types/dataTypes";

export type CodexStatKey =
    | "range"
    | "health"
    | "damage"
    | "defense"
    | "critical"
    | "movement"
    | "vision"
    | "upkeep";

export type CodexStatColumn = {
    key: CodexStatKey;
    /** Short label for column headers. */
    label: string;
    /** The game's own label, used in full text and for assistive technology. */
    fullLabel: string;
    token: string;
    lowerIsBetter?: boolean;
};

export type CodexStatValue = {
    text: string;
    amount: number;
};

export type CodexStatSheet = {
    values: Partial<Record<CodexStatKey, CodexStatValue>>;
    /** Stat lines that are not one plain number, such as conditional bonuses. */
    extraLines: string[];
};

export type CodexRosterSort = {
    key: CodexStatKey;
    direction: "desc" | "asc";
};

const STAT_COLUMNS: readonly CodexStatColumn[] = [
    { key: "range", label: "Range", fullLabel: "Attack Range", token: "AttackRange" },
    { key: "health", label: "Health", fullLabel: "Health", token: "Health" },
    { key: "damage", label: "Damage", fullLabel: "Damage", token: "Damage" },
    { key: "defense", label: "Defense", fullLabel: "Defense", token: "Defense" },
    { key: "critical", label: "Critical", fullLabel: "Critical", token: "Focus" },
    { key: "movement", label: "Move", fullLabel: "Movement Points", token: "MovementPoints" },
    { key: "vision", label: "Vision", fullLabel: "Vision Range", token: "VisionRange" },
    { key: "upkeep", label: "Upkeep", fullLabel: "Dust Upkeep", token: "DustColored", lowerIsBetter: true },
];

const HERO_STAT_KEYS: readonly CodexStatKey[] = [
    "health",
    "damage",
    "defense",
    "critical",
    "movement",
    "vision",
];

const PLAIN_STAT_LINE = /^([+-]?\d+(?:\.\d+)?)(%?)\s*\[([^\]]+)\]\s*(.+)$/;

function normalizedKind(entry: CodexEntry): string {
    return entry.exportKind.trim().toLowerCase();
}

export function getCodexRosterStatColumns(kind: string): readonly CodexStatColumn[] {
    switch (kind.trim().toLowerCase()) {
        case "units":
            return STAT_COLUMNS;
        case "heroes":
            return STAT_COLUMNS.filter((column) => HERO_STAT_KEYS.includes(column.key));
        default:
            return [];
    }
}

function getStatLines(entry: CodexEntry): string[] {
    if (normalizedKind(entry) === "heroes") return getCodexHeroStatLines(entry);

    return parseCodexStructuredDescription(entry).sections
        .filter((section) => section.label.trim().toLowerCase() === "stats")
        .flatMap((section) => section.lines)
        .flatMap((line) => line.split(/\r?\n/))
        .map((line) => line.trim())
        .filter(Boolean);
}

export function buildCodexStatSheet(entry: CodexEntry): CodexStatSheet {
    const values: CodexStatSheet["values"] = {};
    const extraLines: string[] = [];

    for (const line of getStatLines(entry)) {
        const match = line.match(PLAIN_STAT_LINE);
        const column = match
            ? STAT_COLUMNS.find((candidate) => (
                candidate.token === match[3]?.trim() &&
                candidate.fullLabel.toLowerCase() === match[4]?.trim().toLowerCase()
            ))
            : undefined;

        if (!match || !column) {
            extraLines.push(line);
            continue;
        }

        const amount = Number(match[1]);
        const unit = match[2] ?? "";
        const current = values[column.key];

        if (!current) {
            values[column.key] = { amount, text: `${amount}${unit}` };
        } else if (current.amount !== amount) {
            // The export lists two different values for this stat. Show both instead of choosing one.
            values[column.key] = {
                amount: current.amount,
                text: `${current.text} ${amount < 0 ? "" : "+"}${amount}${unit}`,
            };
        }
    }

    return { values, extraLines };
}

export function hasCodexStatValues(sheet: CodexStatSheet): boolean {
    return Object.keys(sheet.values).length > 0;
}

export function getNextRosterSort(current: CodexRosterSort | null, key: CodexStatKey): CodexRosterSort | null {
    if (current?.key !== key) return { key, direction: "desc" };
    return current.direction === "desc" ? { key, direction: "asc" } : null;
}

/** Entries without the stat always come last, whichever way the column is sorted. */
export function sortCodexRosterEntries(
    entries: readonly CodexEntry[],
    sort: CodexRosterSort | null
): CodexEntry[] {
    if (!sort) return [...entries];

    const direction = sort.direction === "desc" ? -1 : 1;

    return entries
        .map((entry, index) => ({
            entry,
            index,
            amount: buildCodexStatSheet(entry).values[sort.key]?.amount ?? null,
        }))
        .sort((left, right) => {
            if (left.amount === null || right.amount === null) {
                if (left.amount === right.amount) return left.index - right.index;
                return left.amount === null ? 1 : -1;
            }

            return (left.amount - right.amount) * direction || left.index - right.index;
        })
        .map((item) => item.entry);
}
