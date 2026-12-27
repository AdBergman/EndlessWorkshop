import { normalizeCodexKind } from "@/lib/codex/codexCategoryConfig";

/**
 * Categories whose entries a list prints by name: what a technology unlocks, which abilities
 * a unit has, who a councilor effect comes from. Without them the rows are silently incomplete,
 * so they are part of opening the list and not something a later visit fills in.
 */
const LIST_DEPENDENCIES: Readonly<Record<string, readonly string[]>> = {
    counciloreffects: ["councilors"],
    diplomatictreaties: ["statuses"],
    districts: ["extractors"],
    equipment: ["abilities"],
    heroes: ["abilities", "factions", "minorfactions"],
    minorfactions: ["populations", "traits", "units"],
    partnereffects: ["councilors"],
    populations: ["factions"],
    resources: ["extractors"],
    tech: ["districts", "equipment", "improvements", "units"],
    traits: ["minorfactions"],
    units: ["abilities", "factions", "minorfactions"],
};

const NO_DEPENDENCIES: readonly string[] = [];

export function getCodexListDependencies(kind: string): readonly string[] {
    return LIST_DEPENDENCIES[normalizeCodexKind(kind)] ?? NO_DEPENDENCIES;
}
