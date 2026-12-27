import { getCodexFactValues } from "@/lib/codex/codexFactValues";
import type { CodexEntry } from "@/types/dataTypes";
import { getDescriptionTokenIcon } from "./descriptionTokenIcons";
import { getUnitClassIcons } from "./unitClassIconResolver";

export type CodexRowIcon = {
    path: string;
    /** White symbols that take the row's ink colour. Yield symbols keep their own colour. */
    isMonochrome: boolean;
};

const CATEGORY_TOKENS: Record<string, string> = {
    food: "FoodColored",
    industry: "IndustryColored",
    dust: "DustColored",
    money: "DustColored",
    science: "ScienceColored",
    influence: "CultureColored",
    approval: "PublicOrderColored",
    publicorder: "PublicOrderColored",
    population: "Population",
};

const MONOCHROME_CATEGORIES = new Set(["population"]);

/**
 * A symbol that says something about this entry. Categories where every row would get
 * the same symbol return null, because a repeated symbol is only noise.
 */
export function getCodexRowIcon(
    entry: Pick<CodexEntry, "exportKind" | "category" | "facts">
): CodexRowIcon | null {
    const kind = entry.exportKind.trim().toLowerCase();

    if (kind === "units" || kind === "heroes") {
        const className = getCodexFactValues(entry as CodexEntry, "Class")[0]?.replace(/\s+hero$/i, "");
        const path = getUnitClassIcons(null, className)[0]?.path;
        return path ? { path, isMonochrome: true } : null;
    }

    if (kind === "improvements" || kind === "districts") {
        const category = (entry.category ?? getCodexFactValues(entry as CodexEntry, "Category")[0] ?? "")
            .trim()
            .toLowerCase();
        const token = CATEGORY_TOKENS[category];
        const path = token ? getDescriptionTokenIcon(token)?.path : null;
        return path ? { path, isMonochrome: MONOCHROME_CATEGORIES.has(category) } : null;
    }

    return null;
}
