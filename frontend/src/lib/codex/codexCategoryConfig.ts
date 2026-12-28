export type CodexCategoryMode =
    | "generic"
    | "actionArchive"
    | "abilityArchive"
    | "diplomacyArchive"
    | "equipmentArchive"
    | "heroArchive"
    | "populationArchive"
    | "questArchive"
    | "statusArchive"
    | "techArchive"
    | "traitArchive"
    | "unitArchive"
    | "referenceSheet";

export const PREFERRED_CODEX_KIND_ORDER = [
    "abilities",
    "actions",
    "councilors",
    "counciloreffects",
    "partnereffects",
    "equipment",
    "factions",
    "diplomatictreaties",
    "heroes",
    "minorfactions",
    "populations",
    "quests",
    "statuses",
    "tech",
    "traits",
    "units",
    "victoryconditions",
    "victorypaths",
    "naturalwonders",
];

export type CodexTopLevelVisibility = "public" | "localOnly" | "hidden";

/** Districts, improvements and resources have a page of their own at /cities. */
const HIDDEN_TOP_LEVEL_CODEX_KINDS = new Set(["bonuses", "districts", "extractors", "improvements", "modifiers", "quests", "resources"]);
const LOCAL_ONLY_TOP_LEVEL_CODEX_KINDS = new Set(["victoryconditions", "victorypaths"]);
const HIDDEN_CATEGORY_BROWSE_KINDS = new Set(["quests"]);
const FULL_WIDTH_REFERENCE_OVERVIEW_KINDS = new Set([
    "counciloreffects",
    "factions",
    "minorfactions",
    "naturalwonders",
    "partnereffects",
]);

export function normalizeCodexKind(kind: string): string {
    return kind.trim().toLowerCase();
}

export function getCodexCategoryMode(kind: string): CodexCategoryMode {
    const normalizedKind = normalizeCodexKind(kind);

    if (normalizedKind === "actions") {
        return "actionArchive";
    }

    if (normalizedKind === "abilities") {
        return "abilityArchive";
    }

    if (normalizedKind === "diplomatictreaties") {
        return "diplomacyArchive";
    }

    if (normalizedKind === "equipment") {
        return "equipmentArchive";
    }

    if (normalizedKind === "heroes") {
        return "heroArchive";
    }

    if (normalizedKind === "populations") {
        return "populationArchive";
    }

    if (normalizedKind === "quests") {
        return "questArchive";
    }

    if (normalizedKind === "statuses") {
        return "statusArchive";
    }

    if (normalizedKind === "tech") {
        return "techArchive";
    }

    if (normalizedKind === "traits") {
        return "traitArchive";
    }

    if (normalizedKind === "units") {
        return "unitArchive";
    }

    if (supportsFullWidthReferenceOverview(normalizedKind)) {
        return "referenceSheet";
    }

    return "generic";
}

export function supportsFullWidthReferenceOverview(kind: string): boolean {
    return FULL_WIDTH_REFERENCE_OVERVIEW_KINDS.has(normalizeCodexKind(kind));
}

export function getCodexTopLevelVisibility(kind: string): CodexTopLevelVisibility {
    const normalizedKind = normalizeCodexKind(kind);

    if (HIDDEN_TOP_LEVEL_CODEX_KINDS.has(normalizedKind)) {
        return "hidden";
    }

    if (LOCAL_ONLY_TOP_LEVEL_CODEX_KINDS.has(normalizedKind)) {
        return "localOnly";
    }

    return "public";
}

export function isLocalCodexTopLevelVisibilityEnabled(): boolean {
    return import.meta.env.DEV;
}

export function isVisibleTopLevelCodexKind(
    kind: string,
    options: { includeLocalOnly?: boolean } = {}
): boolean {
    const visibility = getCodexTopLevelVisibility(kind);

    return visibility === "public" || (visibility === "localOnly" && options.includeLocalOnly === true);
}

export function supportsHiddenCodexCategoryBrowse(kind: string): boolean {
    const normalizedKind = normalizeCodexKind(kind);

    return HIDDEN_CATEGORY_BROWSE_KINDS.has(normalizedKind) ||
        LOCAL_ONLY_TOP_LEVEL_CODEX_KINDS.has(normalizedKind);
}
