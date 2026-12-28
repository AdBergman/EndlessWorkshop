export type TechCoords = {
    xPct: number;
    yPct: number;
};

export type TechUnlockRef = {
    unlockType: string;
    unlockKey: string;
    unlockCategory?: string | null;
    constructibleKind?: string | null;
    fallbackDescriptionLines?: string[] | null;
};

export interface Unit {
    unitKey: string;
    displayName: string;
    artId: string | null;

    faction: string | null;
    isMajorFaction: boolean;

    isHero: boolean;
    isChosen: boolean;

    spawnType: string | null;

    previousUnitKey: string | null;
    nextEvolutionUnitKeys: string[];

    evolutionTierIndex: number | null;

    unitClassKey: string | null;
    unitClassDisplayName?: string | null;
    attackSkillKey: string | null;

    abilityKeys: string[];
    descriptionLines: string[];
    veterancyProgressionLines?: string[];
}

export interface Tech {
    techKey: string;
    name: string;
    era: number;
    type: string;

    unlocks: TechUnlockRef[];
    descriptionLines: string[];

    prereq: string | null;
    factions: string[];
    excludes: string | null;
    technologyPrerequisiteTechKeys?: string[] | null;
    exclusiveTechnologyPrerequisiteTechKeys?: string[] | null;

    coords: TechCoords;
}

export interface Improvement {
    improvementKey: string;
    displayName: string;
    category?: string | null;
    descriptionLines: string[];
    unique?: "City" | "District";
    cost?: string[];
    unlockTechnologyKeys?: string[];
    placementPrerequisites?: ConstructiblePlacementPrerequisites | null;
}

export interface District {
    districtKey: string;
    displayName: string;
    category?: string | null;
    tier?: number | null;
    constructibleLevel?: number | null;
    descriptionLines: string[];
    constructionCost?: string[];
    descriptorKeys?: string[];
    referenceKeys?: string[];
    unlockTechnologyKeys?: string[];
    isFactionSpecific?: boolean | null;
    factionKey?: string | null;
    isVariant?: boolean | null;
    isPlayerFacing?: boolean | null;
    levelUp?: DistrictLevelUp | null;
    placementPrerequisites?: ConstructiblePlacementPrerequisites | null;
}

export interface ConstructibleNeighbourPlacement {
    operator: string | null;
    territoryConstraint: string | null;
    ignoreCliff: boolean | null;
}

export interface ConstructibleTerrainPlacement {
    constraint: string | null;
    terrainTypeKeys?: string[];
    canBuildOnWasteland: boolean | null;
    canBuildOnMud: boolean | null;
}

export interface ConstructibleRiverPlacement {
    constraint: string | null;
}

export interface ConstructiblePointOfInterestPlacement {
    constraint: string | null;
    pointOfInterestKeys?: string[];
}

export interface ConstructiblePlacementPrerequisites {
    neighbourTiles?: ConstructibleNeighbourPlacement | null;
    terrain?: ConstructibleTerrainPlacement | null;
    river?: ConstructibleRiverPlacement | null;
    pointOfInterest?: ConstructiblePointOfInterestPlacement | null;
}

export interface DistrictLevelUp {
    targetDistrictKey: string | null;
    requiredAdjacentDistrictCount: number | null;
    validNeighbourDescriptorKeys?: string[];
    validNeighbourUiMapperKey?: string | null;
    requiredFactionTraitKeys?: string[];
}

export interface CodexMetadataFact {
    label: string;
    value: string;
    referenceKey?: string | null;
}

export interface CodexMetadataSectionItem {
    label: string;
    referenceKey?: string | null;
    facts?: CodexMetadataFact[];
    lines?: string[];
}

export interface CodexMetadataSection {
    title: string;
    lines?: string[];
    items?: CodexMetadataSectionItem[];
}

export interface CodexSvgIcon {
    source: string;
    key: string;
}

export interface Codex {
    exportKind: string;
    entryKey: string;
    displayName: string;
    category?: string | null;
    kind?: string | null;
    descriptionLines: string[];
    referenceKeys: string[];
    facts?: CodexMetadataFact[];
    sections?: CodexMetadataSection[];
    publicContextKeys?: string[];
    svgIcon?: CodexSvgIcon | null;
}

export type CodexEntry = Codex;

export interface CodexIdentityRecord {
    entryKey: string;
    displayName: string;
    routeKind: string;
}

export interface CodexKindSummary {
    exportKind: string;
    count: number;
}

export interface RichFaction {
    factionKey: string;
    publicDisplayName: string;
    lore: string | null;
    factionKind: string | null;
    affinityKey: string | null;
    affinityType: string | null;
    traitKeys: string[];
    populationKeys: string[];
    unitKeys: string[];
    baseUnitKeys: string[];
    heroKeys: string[];
    gatedTechnologyKeys: string[];
    startingFactionQuestKey: string | null;
    specificQuestKeys: string[];
    protectorateTraitKeys: string[];
}

export enum Faction {
    KIN = "KIN",
    LORDS = "LORDS",
    ASPECTS = "ASPECTS",
    NECROPHAGES = "NECROPHAGES",
    TAHUK = "TAHUK"
}

export interface FactionInfo {
    isMajor: boolean;
    /** Legacy selection value; arbitrary imported factions are supported. */
    enumFaction: string | null;
    factionKey?: string;
    uiLabel: string;
    minorName: string | null;
}
