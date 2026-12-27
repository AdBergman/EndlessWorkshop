import {
    buildCodexStatSheet,
    getCodexRosterStatColumns,
    type CodexStatColumn,
    type CodexStatValue,
} from "@/lib/codex/codexStatSheet";
import { parseCodexStructuredDescription } from "@/lib/codex/codexStructuredDescription";
import type { CodexUnitRichEnrichment } from "@/lib/codex/codexUnitRichEnrichment";
import type { CodexEntry } from "@/types/dataTypes";

export type CodexUnitComparisonRole = "previous" | "current" | "next";

export type CodexUnitComparisonColumn = {
    entry: CodexEntry;
    label: string;
    role: CodexUnitComparisonRole;
};

export type CodexUnitComparisonCell = {
    value: CodexStatValue | null;
    /** Difference from the unit being read. Null when there is nothing to compare or no change. */
    delta: { text: string; isBetter: boolean } | null;
};

export type CodexUnitComparisonAbility = {
    label: string;
    referenceKey: string | null;
};

export type CodexUnitComparison = {
    columns: CodexUnitComparisonColumn[];
    rows: Array<{ stat: CodexStatColumn; cells: CodexUnitComparisonCell[] }>;
    /** Abilities each column has that the unit being read does not. */
    addedAbilities: CodexUnitComparisonAbility[][];
    /** Abilities of the unit being read that each column does not have. */
    missingAbilities: CodexUnitComparisonAbility[][];
};

function getGrantedAbilities(entry: CodexEntry): CodexUnitComparisonAbility[] {
    return parseCodexStructuredDescription(entry).sections
        .filter((section) => section.label.trim().toLowerCase() === "granted abilities")
        .flatMap((section) => section.items ?? [])
        .map((item) => ({ label: item.label, referenceKey: item.referenceKey }));
}

function abilityId(ability: CodexUnitComparisonAbility): string {
    return ability.referenceKey ?? ability.label;
}

function abilitiesNotIn(
    abilities: readonly CodexUnitComparisonAbility[],
    others: readonly CodexUnitComparisonAbility[]
): CodexUnitComparisonAbility[] {
    const otherIds = new Set(others.map(abilityId));
    return abilities.filter((ability) => !otherIds.has(abilityId(ability)));
}

function buildDelta(
    stat: CodexStatColumn,
    value: CodexStatValue | undefined,
    base: CodexStatValue | undefined
): CodexUnitComparisonCell["delta"] {
    if (!value || !base) return null;

    const difference = Number((value.amount - base.amount).toFixed(2));
    if (difference === 0) return null;

    const unit = value.text.endsWith("%") ? "%" : "";

    return {
        text: `${difference > 0 ? "+" : "−"}${Math.abs(difference)}${unit}`,
        isBetter: stat.lowerIsBetter ? difference < 0 : difference > 0,
    };
}

export function buildCodexUnitComparison(
    entry: CodexEntry,
    entryLabel: string,
    enrichment: CodexUnitRichEnrichment
): CodexUnitComparison {
    const columns: CodexUnitComparisonColumn[] = [
        ...(enrichment.previousUnit
            ? [{ ...enrichment.previousUnit, role: "previous" as const }]
            : []),
        { entry, label: entryLabel, role: "current" as const },
        ...enrichment.evolvesInto.map((link) => ({ ...link, role: "next" as const })),
    ];
    const sheets = columns.map((column) => buildCodexStatSheet(column.entry));
    const currentIndex = columns.findIndex((column) => column.role === "current");
    const currentSheet = sheets[currentIndex];
    const abilities = columns.map((column) => getGrantedAbilities(column.entry));
    const currentAbilities = abilities[currentIndex] ?? [];

    return {
        columns,
        rows: getCodexRosterStatColumns("units")
            .filter((stat) => sheets.some((sheet) => sheet.values[stat.key]))
            .map((stat) => ({
                stat,
                cells: sheets.map((sheet, index) => ({
                    value: sheet.values[stat.key] ?? null,
                    delta: index === currentIndex
                        ? null
                        : buildDelta(stat, sheet.values[stat.key], currentSheet?.values[stat.key]),
                })),
            })),
        addedAbilities: abilities.map((items) => abilitiesNotIn(items, currentAbilities)),
        missingAbilities: abilities.map((items) => abilitiesNotIn(currentAbilities, items)),
    };
}
