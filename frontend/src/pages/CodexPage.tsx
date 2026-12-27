import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { apiClient, type DataFreshness } from "@/api/apiClient";
import CodexEntryNav from "@/components/Codex/CodexEntryNav";
import CodexEntryDetail from "@/components/Codex/CodexEntryDetail";
import CodexLeftPane from "@/components/Codex/CodexLeftPane";
import CodexOverview, { type CodexOverviewFreshness } from "@/components/Codex/CodexOverview";
import CodexSummaryDetail from "@/components/Codex/CodexSummaryDetail";
import CodexTopPanel from "@/components/Codex/CodexTopPanel";
import {
    createCodexSummaryEntry,
    formatCodexKindLabel,
    getCodexSummaryEntryKey,
    isCodexSummaryEntry,
    type CodexListItem,
} from "@/lib/codex/codexPresentation";
import {
    ALL_CODEX_KIND,
    entryMatchesQuery,
    filterCodexEntries,
    getAutocompleteEntries,
    sortCodexEntries,
} from "@/lib/codex/codexSearch";
import {
    buildActionTypeFilterOptions,
    filterActionEntriesByType,
    type ActionArchiveType,
} from "@/lib/codex/codexActionArchiveFilters";
import {
    buildDiplomacyCategoryFilterOptions,
    filterDiplomacyEntriesByCategory,
    type DiplomacyArchiveCategory,
} from "@/lib/codex/codexDiplomacyArchiveFilters";
import {
    buildDistrictArchiveFilterGroups,
    DEFAULT_DISTRICT_ARCHIVE_FILTERS,
    filterDistrictEntriesByArchiveFilters,
    hasActiveDistrictArchiveFilters,
    isDistrictArchiveEntry,
    type ActiveDistrictArchiveFilters,
    type DistrictArchiveFilterKey,
} from "@/lib/codex/codexDistrictArchiveFilters";
import {
    buildAbilityArchiveFilterOptions,
    entryMatchesAbilityArchiveFilters,
    getAbilityArchiveFactFilterConfig,
    getAbilityArchiveSummary,
    getActiveAbilityArchiveFilterItems,
    type ActiveCodexFactFilters,
} from "@/lib/codex/codexAbilityArchiveFilters";
import {
    buildEquipmentArchiveFilterGroups,
    EMPTY_EQUIPMENT_ARCHIVE_FILTERS,
    entryMatchesEquipmentArchiveFilters,
    hasActiveEquipmentArchiveFilters,
    type ActiveEquipmentArchiveFilters,
    type EquipmentArchiveFilterKey,
} from "@/lib/codex/codexEquipmentArchiveFilters";
import {
    buildHeroArchiveFilterGroups,
    EMPTY_HERO_ARCHIVE_FILTERS,
    entryMatchesHeroArchiveFilters,
    hasActiveHeroArchiveFilters,
    type ActiveHeroArchiveFilters,
    type HeroArchiveFilterKey,
} from "@/lib/codex/codexHeroArchiveFilters";
import {
    buildImprovementCategoryFilterOptions,
    filterImprovementEntriesByCategory,
    type ImprovementArchiveCategory,
} from "@/lib/codex/codexImprovementArchiveFilters";
import {
    buildQuestCategoryFilterGroups,
    filterQuestEntriesByCategory,
    type QuestArchiveFilterValue,
} from "@/lib/codex/codexQuestArchiveFilters";
import {
    buildPopulationTypeFilterOptions,
    filterPopulationEntriesByType,
    type PopulationArchiveFilterValue,
} from "@/lib/codex/codexPopulationArchiveFilters";
import {
    buildStatusScopeFilterOptions,
    filterStatusEntriesByScope,
} from "@/lib/codex/codexStatusArchiveFilters";
import {
    buildTechArchiveFilterGroups,
    EMPTY_TECH_ARCHIVE_FILTERS,
    entryMatchesTechArchiveFilters,
    hasActiveTechArchiveFilters,
    type ActiveTechArchiveFilters,
    type TechArchiveFilterKey,
} from "@/lib/codex/codexTechArchiveFilters";
import {
    buildTraitTypeFilterOptions,
    filterTraitEntriesByType,
    type TraitArchiveType,
} from "@/lib/codex/codexTraitArchiveFilters";
import {
    buildUnitArchiveFilterGroups,
    EMPTY_UNIT_ARCHIVE_FILTERS,
    entryMatchesUnitArchiveFilters,
    hasActiveUnitArchiveFilters,
    type ActiveUnitArchiveFilters,
    type UnitArchiveFilterKey,
} from "@/lib/codex/codexUnitArchiveFilters";
import {
    getCodexCategoryMode,
    isLocalCodexTopLevelVisibilityEnabled,
    isVisibleTopLevelCodexKind,
    normalizeCodexKind,
    PREFERRED_CODEX_KIND_ORDER,
    supportsHiddenCodexCategoryBrowse,
    supportsFullWidthReferenceOverview,
} from "@/lib/codex/codexCategoryConfig";
import {
    codexIdentityFromEntry,
    resolveRelatedCodexTargets,
    resolveRelatedEntries,
} from "@/lib/codex/codexRefs";
import { getCanonicalCodexIdentityRoute } from "@/lib/codex/codexRoute";
import { sortResourceReferenceEntries } from "@/lib/codex/codexShallowReferencePreview";
import { useCodexStore } from "@/stores/codexStore";
import { useDistrictStore } from "@/stores/districtStore";
import {
    getNextRosterSort,
    sortCodexRosterEntries,
    type CodexRosterSort,
    type CodexStatKey,
} from "@/lib/codex/codexStatSheet";
import { getCodexListDependencies } from "@/lib/codex/codexCategoryDependencies";
import { useCodexListPosition } from "@/lib/codex/useCodexListPosition";
import { useLoadForEntry } from "@/lib/codex/useLoadForEntry";
import type { CodexIdentityRecord } from "@/types/dataTypes";
import "./CodexPage.css";

type SelectionIntent = "passive" | "related";

const AUTOMATIC_CATEGORY_PREFETCH_LIMIT = 2;

function getAutomaticCategoryPrefetchCandidates(
    activeKind: string,
    summaries: readonly { exportKind: string }[]
): string[] {
    const activeIndex = PREFERRED_CODEX_KIND_ORDER.indexOf(activeKind);
    if (activeIndex < 0) return [];

    const availableKinds = new Set(
        summaries
            .map((summary) => normalizeCodexKind(summary.exportKind))
            .filter(Boolean)
    );

    return PREFERRED_CODEX_KIND_ORDER
        .slice(activeIndex + 1)
        .filter((category) => availableKinds.has(category))
        .filter((category) => isVisibleTopLevelCodexKind(category))
        .slice(0, AUTOMATIC_CATEGORY_PREFETCH_LIMIT);
}

function formatCodexSnapshotDate(value: string): string | null {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;

    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
        year: "numeric",
    }).format(date);
}

function toCodexOverviewFreshness(dataFreshness: DataFreshness | null | undefined): CodexOverviewFreshness | null {
    if (
        !dataFreshness?.available ||
        !dataFreshness.game ||
        !dataFreshness.gameVersion
    ) {
        return null;
    }

    const snapshotDate = dataFreshness.exportedAtUtc
        ? formatCodexSnapshotDate(dataFreshness.exportedAtUtc)
        : null;

    return {
        mainLine: `${dataFreshness.game} v${dataFreshness.gameVersion}`,
        snapshotDate,
    };
}

export default function CodexPage() {
    const location = useLocation();
    const entries = useCodexStore((state) => state.entries);
    const entriesByKey = useCodexStore((state) => state.entriesByKey);
    const entriesByKindKey = useCodexStore((state) => state.entriesByKindKey);
    const identitiesByKey = useCodexStore((state) => state.identitiesByKey);
    const identitiesByKindKey = useCodexStore((state) => state.identitiesByKindKey);
    const ambiguousIdentityKeys = useCodexStore((state) => state.ambiguousIdentityKeys);
    const identityLoaded = useCodexStore((state) => state.identityLoaded);
    const identityError = useCodexStore((state) => state.identityError);
    const categorySummaries = useCodexStore((state) => state.categorySummaries);
    const loading = useCodexStore((state) => state.loading);
    const error = useCodexStore((state) => state.error);
    const fullLoaded = useCodexStore((state) => state.fullLoaded);
    const categoryLoadStates = useCodexStore((state) => state.categoryLoadStates);
    const categoryErrors = useCodexStore((state) => state.categoryErrors);
    const prefetching = useCodexStore((state) => state.prefetching);
    const summaryLoaded = useCodexStore((state) => state.summaryLoaded);
    const summaryLoading = useCodexStore((state) => state.summaryLoading);
    const summaryError = useCodexStore((state) => state.summaryError);
    const loadEntries = useCodexStore((state) => state.loadEntries);
    const loadIdentities = useCodexStore((state) => state.loadIdentities);
    const loadCategory = useCodexStore((state) => state.loadCategory);
    const prefetchCategories = useCodexStore((state) => state.prefetchCategories);
    const loadSummary = useCodexStore((state) => state.loadSummary);
    const richDistrictByKey = useDistrictStore((state) => state.districtsByKey);
    const districtStoreLoaded = useDistrictStore((state) => state.loaded);
    const districtStoreLoading = useDistrictStore((state) => state.loading);
    const loadDistricts = useDistrictStore((state) => state.loadDistricts);

    const [searchParams, setSearchParams] = useSearchParams();
    const [query, setQuery] = useState("");
    const [selectionIntent, setSelectionIntent] = useState<SelectionIntent>("passive");
    const [activeActionType, setActiveActionType] = useState<ActionArchiveType | null>(null);
    const [activeDiplomacyCategory, setActiveDiplomacyCategory] = useState<DiplomacyArchiveCategory | null>(null);
    const [activeDistrictFilters, setActiveDistrictFilters] = useState<ActiveDistrictArchiveFilters>(
        DEFAULT_DISTRICT_ARCHIVE_FILTERS
    );
    const [activeFactFilters, setActiveFactFilters] = useState<ActiveCodexFactFilters>({});
    const [activeEquipmentFilters, setActiveEquipmentFilters] = useState<ActiveEquipmentArchiveFilters>(
        EMPTY_EQUIPMENT_ARCHIVE_FILTERS
    );
    const [activeHeroFilters, setActiveHeroFilters] = useState<ActiveHeroArchiveFilters>(
        EMPTY_HERO_ARCHIVE_FILTERS
    );
    const [activeUnitFilters, setActiveUnitFilters] = useState<ActiveUnitArchiveFilters>(
        EMPTY_UNIT_ARCHIVE_FILTERS
    );
    const [activeImprovementCategory, setActiveImprovementCategory] = useState<ImprovementArchiveCategory | null>(null);
    const [activePopulationType, setActivePopulationType] = useState<PopulationArchiveFilterValue | null>(null);
    const [activeQuestCategory, setActiveQuestCategory] = useState<QuestArchiveFilterValue | null>(null);
    const [activeStatusScope, setActiveStatusScope] = useState<string | null>(null);
    const [activeTechFilters, setActiveTechFilters] = useState<ActiveTechArchiveFilters>(
        EMPTY_TECH_ARCHIVE_FILTERS
    );
    const [activeTraitType, setActiveTraitType] = useState<TraitArchiveType | null>(null);
    const [dataFreshness, setDataFreshness] = useState<CodexOverviewFreshness | null>(null);

    const deferredQuery = useDeferredValue(query);
    const selectedEntryParam = (searchParams.get("entry") ?? "").trim() || null;
    const activeKind = (searchParams.get("category") ?? "").trim().toLowerCase() || ALL_CODEX_KIND;
    const isLegacyEntryOnlyRoute =
        activeKind === ALL_CODEX_KIND &&
        Boolean(selectedEntryParam) &&
        query.trim().length === 0;
    const uniqueLegacyFullEntry = useMemo(() => {
        if (!isLegacyEntryOnlyRoute || !selectedEntryParam) return undefined;

        const matches = entries.filter((entry) => entry.entryKey === selectedEntryParam);
        return matches.length === 1 ? matches[0] : undefined;
    }, [entries, isLegacyEntryOnlyRoute, selectedEntryParam]);
    const legacyIdentityKeyIsAmbiguous = selectedEntryParam
        ? Boolean(ambiguousIdentityKeys[selectedEntryParam])
        : false;
    const legacyRouteIdentity = selectedEntryParam
        ? identitiesByKey[selectedEntryParam] ?? (
            uniqueLegacyFullEntry && !legacyIdentityKeyIsAmbiguous
                ? codexIdentityFromEntry(uniqueLegacyFullEntry)
                : undefined
        )
        : undefined;
    const selectedEntryKey = selectedEntryParam ?? (
        activeKind === ALL_CODEX_KIND ? null : getCodexSummaryEntryKey(activeKind)
    );
    const shouldLoadFullEntries =
        activeKind === ALL_CODEX_KIND && (
            Boolean(
                isLegacyEntryOnlyRoute &&
                identityError &&
                selectedEntryParam &&
                !entriesByKey[selectedEntryParam]
            ) ||
            query.trim().length > 0
        );
    const activeCategoryLoadState = activeKind === ALL_CODEX_KIND
        ? "idle"
        : fullLoaded
            ? "loaded"
            : categoryLoadStates[activeKind] ?? "idle";
    const activeCategoryResolved = activeKind !== ALL_CODEX_KIND && activeCategoryLoadState === "loaded";
    const legacyEntryRouteResolved = !isLegacyEntryOnlyRoute || (
        identityLoaded
            ? !legacyRouteIdentity
            : Boolean(identityError && selectedEntryParam && (entriesByKey[selectedEntryParam] || fullLoaded))
    );
    const routeEntriesLoading = isLegacyEntryOnlyRoute && !legacyEntryRouteResolved
        ? true
        : shouldLoadFullEntries
            ? !fullLoaded && !error
            : activeKind !== ALL_CODEX_KIND && (
            activeCategoryLoadState === "idle" || activeCategoryLoadState === "loading"
            );
    const routeEntriesResolved = activeKind === ALL_CODEX_KIND
        ? legacyEntryRouteResolved && (!shouldLoadFullEntries || fullLoaded)
        : activeCategoryResolved;
    const routeEntriesError = activeKind === ALL_CODEX_KIND
        ? error
        : categoryErrors[activeKind] ?? null;
    const codexResetNonce = (location.state as { codexResetNonce?: string } | null)?.codexResetNonce ?? null;

    const resultListRef = useRef<HTMLDivElement>(null);
    const detailTitleRef = useRef<HTMLHeadingElement>(null);
    const suppressNextPlainRouteResetRef = useRef(false);
    const lastPlainRouteResetSignatureRef = useRef<string | null>(null);
    const lastHandledResetNonceRef = useRef<string | null>(null);
    const transientSearchEntryKeyRef = useRef<string | null>(null);

    useEffect(() => {
        void loadIdentities();
    }, [loadIdentities]);

    useEffect(() => {
        if (!shouldLoadFullEntries) return;

        void loadEntries();
    }, [loadEntries, shouldLoadFullEntries]);

    useEffect(() => {
        if (activeKind === ALL_CODEX_KIND) return;

        void loadCategory(activeKind);
    }, [activeKind, loadCategory]);

    useEffect(() => {
        if (summaryLoaded || summaryLoading) return;

        void loadSummary();
    }, [loadSummary, summaryLoaded, summaryLoading]);

    useEffect(() => {
        if (
            activeKind === ALL_CODEX_KIND ||
            !activeCategoryResolved ||
            !summaryLoaded ||
            fullLoaded
        ) {
            return;
        }

        void prefetchCategories(getAutomaticCategoryPrefetchCandidates(activeKind, categorySummaries));
    }, [
        activeCategoryResolved,
        activeKind,
        categorySummaries,
        fullLoaded,
        prefetchCategories,
        summaryLoaded,
    ]);

    useEffect(() => {
        let cancelled = false;

        apiClient.getDataFreshness()
            .then((nextDataFreshness) => {
                if (cancelled) return;

                setDataFreshness(toCodexOverviewFreshness(nextDataFreshness));
            })
            .catch(() => {
                if (cancelled) return;

                setDataFreshness(null);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const includeLocalOnlyCategories = isLocalCodexTopLevelVisibilityEnabled();

    const filterOptions = useMemo(() => {
        const kindCounts = categorySummaries.length > 0
            ? categorySummaries.reduce<Map<string, number>>((acc, summary) => {
                const exportKind = normalizeCodexKind(summary.exportKind);
                if (!exportKind || summary.count <= 0) return acc;

                acc.set(exportKind, (acc.get(exportKind) ?? 0) + summary.count);
                return acc;
            }, new Map<string, number>())
            : entries.reduce<Map<string, number>>((acc, entry) => {
                const exportKind = normalizeCodexKind(entry.exportKind);
                if (!exportKind) return acc;

                const nextCount = (acc.get(exportKind) ?? 0) + 1;
                acc.set(exportKind, nextCount);
                return acc;
            }, new Map<string, number>());

        const knownKinds = PREFERRED_CODEX_KIND_ORDER
            .filter((kind) => kindCounts.has(kind))
            .filter((kind) => isVisibleTopLevelCodexKind(kind, {
                includeLocalOnly: includeLocalOnlyCategories,
            }));
        const extraKinds = Array.from(kindCounts.keys())
            .filter((kind) => !PREFERRED_CODEX_KIND_ORDER.includes(kind))
            .filter((kind) => isVisibleTopLevelCodexKind(kind, {
                includeLocalOnly: includeLocalOnlyCategories,
            }))
            .sort((left, right) => left.localeCompare(right));

        const orderedKinds = [...knownKinds, ...extraKinds];

        return [
            {
                kind: ALL_CODEX_KIND,
                label: "All",
                count: Array.from(kindCounts.values()).reduce((sum, count) => sum + count, 0),
            },
            ...orderedKinds.map((kind) => ({
                kind,
                label: formatCodexKindLabel(kind),
                count: kindCounts.get(kind) ?? 0,
            })),
        ];
    }, [categorySummaries, entries, includeLocalOnlyCategories]);
    const activeCategorySupportsBrowse = activeKind !== ALL_CODEX_KIND && (
        filterOptions.some((option) => option.kind === activeKind) ||
        supportsHiddenCodexCategoryBrowse(activeKind)
    );

    const categoryMode = getCodexCategoryMode(activeKind);
    const isActionArchiveMode = categoryMode === "actionArchive";
    const isAbilityCatalogMode = categoryMode === "abilityArchive";
    const isDiplomacyArchiveMode = categoryMode === "diplomacyArchive";
    const isDistrictArchiveMode = categoryMode === "districtArchive";
    const isEquipmentArchiveMode = categoryMode === "equipmentArchive";
    const isHeroArchiveMode = categoryMode === "heroArchive";
    const isImprovementArchiveMode = categoryMode === "improvementArchive";
    const isPopulationArchiveMode = categoryMode === "populationArchive";
    const isQuestArchiveMode = categoryMode === "questArchive";
    const isStatusArchiveMode = categoryMode === "statusArchive";
    const isTechArchiveMode = categoryMode === "techArchive";
    const isTraitArchiveMode = categoryMode === "traitArchive";
    const isUnitArchiveMode = categoryMode === "unitArchive";
    const districtArchiveEntries = useMemo(
        () => sortCodexEntries(entries.filter(isDistrictArchiveEntry)),
        [entries]
    );
    const searchFilteredEntries = useMemo(
        () => (
            isDistrictArchiveMode
                ? districtArchiveEntries.filter((entry) => entryMatchesQuery(entry, deferredQuery))
                : filterCodexEntries(entries, { query: deferredQuery, kind: activeKind })
        ),
        [activeKind, deferredQuery, districtArchiveEntries, entries, isDistrictArchiveMode]
    );
    const activeKindEntries = useMemo(
        () => (
            isDistrictArchiveMode
                ? districtArchiveEntries
                : filterCodexEntries(entries, { kind: activeKind })
        ),
        [activeKind, districtArchiveEntries, entries, isDistrictArchiveMode]
    );

    const factFilterConfig = useMemo(
        () => getAbilityArchiveFactFilterConfig(activeKind),
        [activeKind]
    );

    useEffect(() => {
        if (isActionArchiveMode) return;

        setActiveActionType((current) => current ? null : current);
    }, [isActionArchiveMode]);

    const actionTypeOptions = useMemo(
        () => (
            isActionArchiveMode
                ? buildActionTypeFilterOptions(searchFilteredEntries)
                : []
        ),
        [isActionArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isDiplomacyArchiveMode) return;

        setActiveDiplomacyCategory((current) => current ? null : current);
    }, [isDiplomacyArchiveMode]);

    const diplomacyCategoryOptions = useMemo(
        () => (
            isDiplomacyArchiveMode
                ? buildDiplomacyCategoryFilterOptions(searchFilteredEntries)
                : []
        ),
        [isDiplomacyArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isDistrictArchiveMode) return;

        setActiveDistrictFilters((current) => (
            hasActiveDistrictArchiveFilters(current)
                ? DEFAULT_DISTRICT_ARCHIVE_FILTERS
                : current
        ));
    }, [isDistrictArchiveMode]);

    useLoadForEntry(isDistrictArchiveMode ? activeKind : null, {
        loaded: districtStoreLoaded,
        loading: districtStoreLoading,
        load: loadDistricts,
    });

    const districtFilterGroups = useMemo(
        () => (
            isDistrictArchiveMode
                ? buildDistrictArchiveFilterGroups(
                    searchFilteredEntries,
                    activeDistrictFilters,
                    richDistrictByKey,
                    activeKindEntries
                )
                : []
        ),
        [activeDistrictFilters, activeKindEntries, isDistrictArchiveMode, richDistrictByKey, searchFilteredEntries]
    );

    const factFilterOptions = useMemo(
        () => buildAbilityArchiveFilterOptions(searchFilteredEntries, factFilterConfig, activeFactFilters),
        [activeFactFilters, factFilterConfig, searchFilteredEntries]
    );

    useEffect(() => {
        const allowedLabels = new Set(factFilterConfig.map((filter) => filter.label));

        setActiveFactFilters((current) => {
            const next = Object.fromEntries(
                Object.entries(current).filter(([label, value]) => allowedLabels.has(label) && value.trim())
            );
            return Object.keys(next).length === Object.keys(current).length ? current : next;
        });
    }, [factFilterConfig]);

    useEffect(() => {
        if (isEquipmentArchiveMode) return;

        setActiveEquipmentFilters((current) => (
            hasActiveEquipmentArchiveFilters(current) ? EMPTY_EQUIPMENT_ARCHIVE_FILTERS : current
        ));
    }, [isEquipmentArchiveMode]);

    const equipmentFilterGroups = useMemo(
        () => (
            isEquipmentArchiveMode
                ? buildEquipmentArchiveFilterGroups(searchFilteredEntries, activeEquipmentFilters)
                : []
        ),
        [activeEquipmentFilters, isEquipmentArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isHeroArchiveMode) return;

        setActiveHeroFilters((current) => (
            hasActiveHeroArchiveFilters(current) ? EMPTY_HERO_ARCHIVE_FILTERS : current
        ));
    }, [isHeroArchiveMode]);

    const heroFilterGroups = useMemo(
        () => (
            isHeroArchiveMode
                ? buildHeroArchiveFilterGroups(searchFilteredEntries, activeHeroFilters)
                : []
        ),
        [activeHeroFilters, isHeroArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isUnitArchiveMode) return;

        setActiveUnitFilters((current) => (
            hasActiveUnitArchiveFilters(current) ? EMPTY_UNIT_ARCHIVE_FILTERS : current
        ));
    }, [isUnitArchiveMode]);

    const unitFilterGroups = useMemo(
        () => (
            isUnitArchiveMode
                ? buildUnitArchiveFilterGroups(searchFilteredEntries, activeUnitFilters)
                : []
        ),
        [activeUnitFilters, isUnitArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isImprovementArchiveMode) return;

        setActiveImprovementCategory((current) => current ? null : current);
    }, [isImprovementArchiveMode]);

    const improvementCategoryOptions = useMemo(
        () => (
            isImprovementArchiveMode
                ? buildImprovementCategoryFilterOptions(searchFilteredEntries)
                : []
        ),
        [isImprovementArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isPopulationArchiveMode) return;

        setActivePopulationType((current) => current ? null : current);
    }, [isPopulationArchiveMode]);

    const populationTypeOptions = useMemo(
        () => (
            isPopulationArchiveMode
                ? buildPopulationTypeFilterOptions(searchFilteredEntries)
                : []
        ),
        [isPopulationArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isQuestArchiveMode) return;

        setActiveQuestCategory((current) => current ? null : current);
    }, [isQuestArchiveMode]);

    const codexReferenceIndexes = useMemo(
        () => ({ entriesByKey, entriesByKindKey }),
        [entriesByKey, entriesByKindKey]
    );
    const codexIdentityIndexes = useMemo(
        () => ({ identitiesByKey, identitiesByKindKey }),
        [identitiesByKey, identitiesByKindKey]
    );

    const questCategoryGroups = useMemo(
        () => (
            isQuestArchiveMode
                ? buildQuestCategoryFilterGroups(searchFilteredEntries, codexReferenceIndexes)
                : []
        ),
        [codexReferenceIndexes, isQuestArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isStatusArchiveMode) return;

        setActiveStatusScope((current) => current ? null : current);
    }, [isStatusArchiveMode]);

    const statusScopeOptions = useMemo(
        () => (
            isStatusArchiveMode
                ? buildStatusScopeFilterOptions(searchFilteredEntries)
                : []
        ),
        [isStatusArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isTechArchiveMode) return;

        setActiveTechFilters((current) => (
            hasActiveTechArchiveFilters(current) ? EMPTY_TECH_ARCHIVE_FILTERS : current
        ));
    }, [isTechArchiveMode]);

    const techFilterGroups = useMemo(
        () => (
            isTechArchiveMode
                ? buildTechArchiveFilterGroups(searchFilteredEntries, activeTechFilters)
                : []
        ),
        [activeTechFilters, isTechArchiveMode, searchFilteredEntries]
    );

    useEffect(() => {
        if (isTraitArchiveMode) return;

        setActiveTraitType((current) => current ? null : current);
    }, [isTraitArchiveMode]);

    const traitTypeOptions = useMemo(
        () => (
            isTraitArchiveMode
                ? buildTraitTypeFilterOptions(searchFilteredEntries)
                : []
        ),
        [isTraitArchiveMode, searchFilteredEntries]
    );

    const archiveFilteredEntries = useMemo(
        () => {
            if (isActionArchiveMode) {
                return filterActionEntriesByType(searchFilteredEntries, activeActionType);
            }

            if (isDiplomacyArchiveMode) {
                return filterDiplomacyEntriesByCategory(searchFilteredEntries, activeDiplomacyCategory);
            }

            if (isDistrictArchiveMode) {
                return filterDistrictEntriesByArchiveFilters(
                    searchFilteredEntries,
                    activeDistrictFilters,
                    selectedEntryParam,
                    richDistrictByKey,
                    activeKindEntries
                );
            }

            if (isAbilityCatalogMode) {
                if (Object.keys(activeFactFilters).length === 0) {
                    return searchFilteredEntries;
                }

                return searchFilteredEntries.filter((entry) =>
                    entryMatchesAbilityArchiveFilters(entry, activeFactFilters, factFilterConfig)
                );
            }

            if (isStatusArchiveMode) {
                return filterStatusEntriesByScope(searchFilteredEntries, activeStatusScope);
            }

            if (isTechArchiveMode) {
                if (!hasActiveTechArchiveFilters(activeTechFilters)) {
                    return searchFilteredEntries;
                }

                return searchFilteredEntries.filter((entry) =>
                    entryMatchesTechArchiveFilters(entry, activeTechFilters)
                );
            }

            if (isImprovementArchiveMode) {
                return filterImprovementEntriesByCategory(searchFilteredEntries, activeImprovementCategory);
            }

            if (isPopulationArchiveMode) {
                return filterPopulationEntriesByType(searchFilteredEntries, activePopulationType);
            }

            if (isQuestArchiveMode) {
                return filterQuestEntriesByCategory(searchFilteredEntries, activeQuestCategory, codexReferenceIndexes);
            }

            if (isTraitArchiveMode) {
                return filterTraitEntriesByType(searchFilteredEntries, activeTraitType);
            }

            if (isEquipmentArchiveMode) {
                if (!hasActiveEquipmentArchiveFilters(activeEquipmentFilters)) {
                    return searchFilteredEntries;
                }

                return searchFilteredEntries.filter((entry) =>
                    entryMatchesEquipmentArchiveFilters(entry, activeEquipmentFilters)
                );
            }

            if (isHeroArchiveMode) {
                if (!hasActiveHeroArchiveFilters(activeHeroFilters)) {
                    return searchFilteredEntries;
                }

                return searchFilteredEntries.filter((entry) =>
                    entryMatchesHeroArchiveFilters(entry, activeHeroFilters)
                );
            }

            if (isUnitArchiveMode) {
                if (!hasActiveUnitArchiveFilters(activeUnitFilters)) {
                    return searchFilteredEntries;
                }

                return searchFilteredEntries.filter((entry) =>
                    entryMatchesUnitArchiveFilters(entry, activeUnitFilters)
                );
            }

            return searchFilteredEntries;
        },
        [
            activeActionType,
            activeKindEntries,
            activeDiplomacyCategory,
            activeDistrictFilters,
            activeEquipmentFilters,
            activeFactFilters,
            activeHeroFilters,
            activeImprovementCategory,
            activePopulationType,
            activeQuestCategory,
            codexReferenceIndexes,
            activeStatusScope,
            activeTechFilters,
            activeTraitType,
            activeUnitFilters,
            selectedEntryParam,
            factFilterConfig,
            isActionArchiveMode,
            isAbilityCatalogMode,
            isDiplomacyArchiveMode,
            isDistrictArchiveMode,
            isEquipmentArchiveMode,
            isHeroArchiveMode,
            isImprovementArchiveMode,
            isPopulationArchiveMode,
            isQuestArchiveMode,
            isStatusArchiveMode,
            isTechArchiveMode,
            isTraitArchiveMode,
            isUnitArchiveMode,
            richDistrictByKey,
            searchFilteredEntries,
        ]
    );

    const [rosterSort, setRosterSort] = useState<CodexRosterSort | null>(null);
    useEffect(() => {
        setRosterSort(null);
    }, [activeKind]);
    const toggleRosterSort = useCallback((key: CodexStatKey) => {
        setRosterSort((current) => getNextRosterSort(current, key));
    }, []);
    const filteredEntries = useMemo(
        () => rosterSort ? sortCodexRosterEntries(archiveFilteredEntries, rosterSort) : archiveFilteredEntries,
        [archiveFilteredEntries, rosterSort]
    );

    const autocompleteEntries = useMemo(
        () => (
            isDistrictArchiveMode
                ? filterCodexEntries(districtArchiveEntries, { query }).slice(0, 7)
                : getAutocompleteEntries(entries, { query, kind: activeKind, limit: 7 })
        ),
        [activeKind, districtArchiveEntries, entries, isDistrictArchiveMode, query]
    );

    const activeKindLabel = useMemo(
        () => filterOptions.find((option) => option.kind === activeKind)?.label ?? formatCodexKindLabel(activeKind),
        [activeKind, filterOptions]
    );
    const categoryShelfOptions = useMemo(
        () => filterOptions,
        [filterOptions]
    );
    const hasDeferredQuery = deferredQuery.trim().length > 0;
    const hasActiveFactFilters = Object.keys(activeFactFilters).length > 0;
    const hasActiveDistrictFilters = isDistrictArchiveMode &&
        hasActiveDistrictArchiveFilters(activeDistrictFilters);
    const activeFactFilterItems = useMemo(
        () => getActiveAbilityArchiveFilterItems(activeFactFilters, factFilterConfig),
        [activeFactFilters, factFilterConfig]
    );
    const abilityArchiveSummary = useMemo(
        () => (
            isAbilityCatalogMode
                ? getAbilityArchiveSummary(activeFactFilterItems, filteredEntries.length)
                : null
        ),
        [activeFactFilterItems, filteredEntries.length, isAbilityCatalogMode]
    );

    const displayEntries = useMemo<CodexListItem[]>(() => {
        if (activeKind === ALL_CODEX_KIND) {
            return filteredEntries;
        }

        return activeCategorySupportsBrowse
            ? [createCodexSummaryEntry(activeKind, activeKindLabel, filteredEntries.length), ...filteredEntries]
            : filteredEntries;
    }, [activeCategorySupportsBrowse, activeKind, activeKindLabel, filteredEntries]);

    const groupedFilteredEntries = useMemo(
        () => filteredEntries,
        [filteredEntries]
    );

    const selectedListItem = useMemo(() => {
        if (!selectedEntryKey) return null;

        for (const entry of displayEntries) {
            if (entry.entryKey === selectedEntryKey) return entry;
        }

        return null;
    }, [displayEntries, selectedEntryKey]);

    const selectedEntry = useMemo(
        () => (
            selectedListItem && !isCodexSummaryEntry(selectedListItem)
                ? selectedListItem
                : null
        ),
        [selectedListItem]
    );
    const overviewOptions = useMemo(
        () => filterOptions.filter((option) => option.kind !== ALL_CODEX_KIND),
        [filterOptions]
    );
    const totalEntryCount = filterOptions.find((option) => option.kind === ALL_CODEX_KIND)?.count ?? entries.length;
    const isOverviewState =
        activeKind === ALL_CODEX_KIND &&
        !hasDeferredQuery &&
        (!selectedEntryKey || selectedListItem === null);
    const hasOverviewCategories = overviewOptions.length > 0;
    const isOverviewLoading =
        isOverviewState &&
        entries.length === 0 &&
        !hasOverviewCategories &&
        !summaryError &&
        (loading || summaryLoading || !summaryLoaded);
    const isFullWidthReferenceOverviewState =
        supportsFullWidthReferenceOverview(activeKind) &&
        !hasDeferredQuery &&
        !selectedEntryParam &&
        Boolean(selectedListItem && isCodexSummaryEntry(selectedListItem));
    const summaryDetailEntries = useMemo(
        () => (
            isFullWidthReferenceOverviewState && activeKind === "resources"
                ? sortResourceReferenceEntries(groupedFilteredEntries)
                : groupedFilteredEntries
        ),
        [activeKind, groupedFilteredEntries, isFullWidthReferenceOverviewState]
    );
    const useCompactHeader = activeKind !== ALL_CODEX_KIND || Boolean(selectedEntryParam);
    const showResultsPane = !isOverviewState && !isFullWidthReferenceOverviewState;
    const isPlainRouteReset =
        location.pathname === "/codex" &&
        location.search === "" &&
        Boolean(codexResetNonce);

    const resolvedRelatedEntries = useMemo(
        () => resolveRelatedEntries(selectedEntry, codexReferenceIndexes),
        [codexReferenceIndexes, selectedEntry]
    );
    const resolvedRelatedTargets = useMemo(
        () => resolveRelatedCodexTargets(selectedEntry, codexReferenceIndexes, codexIdentityIndexes),
        [codexIdentityIndexes, codexReferenceIndexes, selectedEntry]
    );
    // Lists and entries print text from other categories. They load those themselves instead of
    // depending on what the reader happened to open earlier.
    const missingRelatedKinds = useMemo(() => (
        [...new Set([
            ...getCodexListDependencies(activeKind),
            ...resolvedRelatedTargets
                .filter((target) => !target.entry)
                .map((target) => normalizeCodexKind(target.identity.routeKind)),
        ])]
            .filter((kind) => kind && (categoryLoadStates[kind] ?? "idle") === "idle")
            .sort()
            .join(",")
    ), [activeKind, categoryLoadStates, resolvedRelatedTargets]);

    useEffect(() => {
        if (!missingRelatedKinds || !activeCategoryResolved || fullLoaded) return;

        missingRelatedKinds.split(",").forEach((kind) => void loadCategory(kind));
    }, [activeCategoryResolved, fullLoaded, loadCategory, missingRelatedKinds]);

    const relatedEntriesLoading = useMemo(() => {
        if (!prefetching || !selectedEntry) return false;

        const resolvedKeys = new Set(resolvedRelatedEntries.map((entry) => entry.entryKey));
        return [...(selectedEntry.publicContextKeys ?? []), ...(selectedEntry.referenceKeys ?? [])]
            .map((referenceKey) => referenceKey.trim())
            .some((referenceKey) => (
                referenceKey &&
                referenceKey !== selectedEntry.entryKey &&
                !resolvedKeys.has(referenceKey)
            ));
    }, [prefetching, resolvedRelatedEntries, selectedEntry]);

    const updateSelectedEntry = useCallback(
        (entryKey: string | null, options?: { category?: string | null; replace?: boolean; suppressPlainRouteReset?: boolean }) => {
            if (!entryKey && options?.suppressPlainRouteReset) {
                suppressNextPlainRouteResetRef.current = true;
            }

            setSearchParams(
                (currentParams) => {
                    const nextParams = new URLSearchParams(currentParams);

                    if (options?.category === null) {
                        nextParams.delete("category");
                    } else if (options?.category) {
                        nextParams.set("category", options.category);
                    }

                    if (entryKey && !entryKey.startsWith("__summary__:")) {
                        // Keep route URLs canonical when a category is added to an existing entry-only link.
                        nextParams.delete("entry");
                        nextParams.set("entry", entryKey);
                    } else {
                        nextParams.delete("entry");
                    }

                    return nextParams;
                },
                { replace: options?.replace ?? false }
            );
        },
        [setSearchParams]
    );

    const getSelectableEntryKey = useCallback((entry: CodexListItem | null): string | null => {
        if (!entry) return null;
        return entry.entryKey;
    }, []);

    const selectKind = useCallback(
        (kind: string) => {
            setSelectionIntent("passive");

            if (kind === ALL_CODEX_KIND) {
                updateSelectedEntry(null, { category: null, suppressPlainRouteReset: true });
                return;
            }

            updateSelectedEntry(null, { category: kind });
        },
        [updateSelectedEntry]
    );

    const selectEntry = useCallback(
        (entry: CodexListItem, intent: SelectionIntent = "passive") => {
            const selectableEntryKey = getSelectableEntryKey(entry);
            if (!selectableEntryKey) return;

            if (isCodexSummaryEntry(entry)) {
                selectKind(entry.summaryKind);
                return;
            }

            const route = getCanonicalCodexIdentityRoute(codexIdentityFromEntry(entry));
            if (!route) return;
            transientSearchEntryKeyRef.current = null;

            if (activeKind !== ALL_CODEX_KIND && route.category !== activeKind) {
                setSelectionIntent("passive");
            }

            if (query && !isCodexSummaryEntry(entry) && !entryMatchesQuery(entry, query)) {
                setQuery("");
            }

            setSelectionIntent(intent);
            updateSelectedEntry(route.entry, { category: route.category });
        },
        [activeKind, getSelectableEntryKey, query, selectKind, updateSelectedEntry]
    );

    const selectIdentity = useCallback(
        (identity: CodexIdentityRecord, intent: SelectionIntent = "related") => {
            const route = getCanonicalCodexIdentityRoute(identity);
            if (!route) return;
            transientSearchEntryKeyRef.current = null;

            if (activeKind !== ALL_CODEX_KIND && route.category !== activeKind) {
                setSelectionIntent("passive");
            }
            if (query) {
                setQuery("");
            }
            setSelectionIntent(intent);
            updateSelectedEntry(route.entry, { category: route.category });
        },
        [activeKind, query, updateSelectedEntry]
    );

    useEffect(() => {
        if (!isLegacyEntryOnlyRoute || !identityLoaded || !legacyRouteIdentity) return;
        if (transientSearchEntryKeyRef.current === selectedEntryParam) return;

        const route = getCanonicalCodexIdentityRoute(legacyRouteIdentity);
        if (!route) return;

        updateSelectedEntry(route.entry, {
            category: route.category,
            replace: true,
        });
    }, [
        identityLoaded,
        isLegacyEntryOnlyRoute,
        legacyRouteIdentity,
        selectedEntryParam,
        updateSelectedEntry,
    ]);

    useEffect(() => {
        if (location.pathname !== "/codex" || location.search !== "") {
            lastPlainRouteResetSignatureRef.current = null;
            return;
        }

        const plainRouteResetSignature = `${location.key}:${codexResetNonce ?? ""}`;
        if (lastPlainRouteResetSignatureRef.current === plainRouteResetSignature) {
            return;
        }
        lastPlainRouteResetSignatureRef.current = plainRouteResetSignature;

        if (suppressNextPlainRouteResetRef.current) {
            suppressNextPlainRouteResetRef.current = false;
            return;
        }

        if (codexResetNonce && lastHandledResetNonceRef.current === codexResetNonce) {
            return;
        }

        lastHandledResetNonceRef.current = codexResetNonce;
        setQuery("");
        setSelectionIntent("passive");
    }, [codexResetNonce, location.key, location.pathname, location.search]);

    useEffect(() => {
        if (activeKind === ALL_CODEX_KIND) return;
        if (!activeCategoryResolved || !summaryLoaded) return;

        if (selectedEntryParam) {
            const requestedEntry = entriesByKindKey[activeKind]?.[selectedEntryParam];
            if (requestedEntry) return;

            updateSelectedEntry(null, {
                category: activeCategorySupportsBrowse ? activeKind : null,
                replace: true,
            });
            return;
        }

        if (!activeCategorySupportsBrowse) {
            updateSelectedEntry(null, { category: null, replace: true });
        }
    }, [
        activeCategorySupportsBrowse,
        activeCategoryResolved,
        activeKind,
        entriesByKindKey,
        selectedEntryParam,
        summaryLoaded,
        updateSelectedEntry,
    ]);

    useEffect(() => {
        if (!routeEntriesResolved) return;
        if (isPlainRouteReset) return;
        if (
            activeKind !== ALL_CODEX_KIND &&
            !activeCategorySupportsBrowse &&
            !selectedEntryParam
        ) {
            return;
        }

        const firstVisibleEntry = displayEntries[0] ?? null;
        const isSelectedVisible = Boolean(selectedEntryKey && selectedListItem);
        const shouldShowOverview = activeKind === ALL_CODEX_KIND && !hasDeferredQuery && !isSelectedVisible;

        if (!firstVisibleEntry) {
            if (selectedEntryKey) {
                updateSelectedEntry(null, { replace: true });
            }
            return;
        }

        if (shouldShowOverview) {
            return;
        }

        if (!isSelectedVisible) {
            if (activeKind !== ALL_CODEX_KIND && selectedEntryParam) {
                // Exact category routes are validated after the requested category resolves.
                return;
            }

            const firstVisibleEntryKey = getSelectableEntryKey(firstVisibleEntry);
            if (activeKind === ALL_CODEX_KIND && query.trim().length > 0) {
                transientSearchEntryKeyRef.current = firstVisibleEntryKey;
            }
            updateSelectedEntry(firstVisibleEntryKey, { replace: true });
        }
    }, [
        activeCategorySupportsBrowse,
        activeKind,
        displayEntries,
        getSelectableEntryKey,
        hasDeferredQuery,
        isPlainRouteReset,
        query,
        routeEntriesResolved,
        selectedEntryParam,
        selectedEntryKey,
        selectedListItem,
        updateSelectedEntry,
    ]);

    useEffect(() => {
        if (!selectedListItem) return;

        const scrollEntryKey = selectedListItem.entryKey;
        const rowButtons = Array.from(
            resultListRef.current?.querySelectorAll<HTMLElement>("[data-entry-key]") ?? []
        );
        const matchingRow = rowButtons.find((row) => row.dataset.entryKey === scrollEntryKey);

        if (typeof matchingRow?.scrollIntoView === "function") {
            matchingRow.scrollIntoView({
                block: "nearest",
                inline: "nearest",
            });
        }
    }, [selectedListItem]);

    useEffect(() => {
        if (selectionIntent !== "related" || !selectedEntry) return;

        detailTitleRef.current?.focus({ preventScroll: true });
        if (typeof detailTitleRef.current?.scrollIntoView === "function") {
            detailTitleRef.current.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }

        setSelectionIntent("passive");
    }, [selectionIntent, selectedEntry]);

    const returnFiltersToArchive = useCallback((isArchiveMode: boolean) => {
        if (!isArchiveMode || !selectedEntryParam) return;

        updateSelectedEntry(null, { category: activeKind });
    }, [activeKind, selectedEntryParam, updateSelectedEntry]);

    const clearActionType = useCallback(() => {
        setActiveActionType(null);
        returnFiltersToArchive(isActionArchiveMode);
    }, [isActionArchiveMode, returnFiltersToArchive]);

    const toggleActionType = useCallback((type: ActionArchiveType) => {
        setActiveActionType((current) => current === type ? null : type);
        returnFiltersToArchive(isActionArchiveMode);
    }, [isActionArchiveMode, returnFiltersToArchive]);

    const clearDiplomacyCategory = useCallback(() => {
        setActiveDiplomacyCategory(null);
        returnFiltersToArchive(isDiplomacyArchiveMode);
    }, [isDiplomacyArchiveMode, returnFiltersToArchive]);

    const toggleDiplomacyCategory = useCallback((category: DiplomacyArchiveCategory) => {
        setActiveDiplomacyCategory((current) => current === category ? null : category);
        returnFiltersToArchive(isDiplomacyArchiveMode);
    }, [isDiplomacyArchiveMode, returnFiltersToArchive]);

    const clearDistrictFilters = useCallback(() => {
        setActiveDistrictFilters(DEFAULT_DISTRICT_ARCHIVE_FILTERS);
        returnFiltersToArchive(isDistrictArchiveMode);
    }, [isDistrictArchiveMode, returnFiltersToArchive]);

    const toggleDistrictFilter = useCallback((filterKey: DistrictArchiveFilterKey, value: string) => {
        setActiveDistrictFilters((current) => {
            if (filterKey === "family") {
                return {
                    ...current,
                    family: current.family === value ? null : value as ActiveDistrictArchiveFilters["family"],
                };
            }

            return current;
        });
        returnFiltersToArchive(isDistrictArchiveMode);
    }, [isDistrictArchiveMode, returnFiltersToArchive]);

    const clearFactFilters = useCallback(() => {
        setActiveFactFilters({});
        returnFiltersToArchive(isAbilityCatalogMode);
    }, [isAbilityCatalogMode, returnFiltersToArchive]);

    const toggleFactFilter = useCallback((label: string, value: string) => {
        setActiveFactFilters((current) => {
            const next = { ...current };
            if (next[label] === value) {
                delete next[label];
            } else {
                next[label] = value;
            }
            return next;
        });
        returnFiltersToArchive(isAbilityCatalogMode);
    }, [isAbilityCatalogMode, returnFiltersToArchive]);

    const clearEquipmentFilters = useCallback(() => {
        setActiveEquipmentFilters(EMPTY_EQUIPMENT_ARCHIVE_FILTERS);
        returnFiltersToArchive(isEquipmentArchiveMode);
    }, [isEquipmentArchiveMode, returnFiltersToArchive]);

    const toggleEquipmentFilter = useCallback((filterKey: EquipmentArchiveFilterKey, value: string) => {
        setActiveEquipmentFilters((current) => ({
            ...current,
            [filterKey]: current[filterKey] === value ? null : value,
        }));
        returnFiltersToArchive(isEquipmentArchiveMode);
    }, [isEquipmentArchiveMode, returnFiltersToArchive]);

    const clearHeroFilters = useCallback(() => {
        setActiveHeroFilters(EMPTY_HERO_ARCHIVE_FILTERS);
        returnFiltersToArchive(isHeroArchiveMode);
    }, [isHeroArchiveMode, returnFiltersToArchive]);

    const toggleHeroFilter = useCallback((filterKey: HeroArchiveFilterKey, value: string) => {
        setActiveHeroFilters((current) => ({
            ...current,
            [filterKey]: current[filterKey] === value ? null : value,
        }));
        returnFiltersToArchive(isHeroArchiveMode);
    }, [isHeroArchiveMode, returnFiltersToArchive]);

    const clearUnitFilters = useCallback(() => {
        setActiveUnitFilters(EMPTY_UNIT_ARCHIVE_FILTERS);
        returnFiltersToArchive(isUnitArchiveMode);
    }, [isUnitArchiveMode, returnFiltersToArchive]);

    const toggleUnitFilter = useCallback((filterKey: UnitArchiveFilterKey, value: string) => {
        setActiveUnitFilters((current) => ({
            ...current,
            [filterKey]: current[filterKey] === value ? null : value,
        }));
        returnFiltersToArchive(isUnitArchiveMode);
    }, [isUnitArchiveMode, returnFiltersToArchive]);

    const clearImprovementCategory = useCallback(() => {
        setActiveImprovementCategory(null);
        returnFiltersToArchive(isImprovementArchiveMode);
    }, [isImprovementArchiveMode, returnFiltersToArchive]);

    const toggleImprovementCategory = useCallback((category: ImprovementArchiveCategory) => {
        setActiveImprovementCategory((current) => current === category ? null : category);
        returnFiltersToArchive(isImprovementArchiveMode);
    }, [isImprovementArchiveMode, returnFiltersToArchive]);

    const clearPopulationType = useCallback(() => {
        setActivePopulationType(null);
        returnFiltersToArchive(isPopulationArchiveMode);
    }, [isPopulationArchiveMode, returnFiltersToArchive]);

    const togglePopulationType = useCallback((type: PopulationArchiveFilterValue) => {
        setActivePopulationType((current) => current === type ? null : type);
        returnFiltersToArchive(isPopulationArchiveMode);
    }, [isPopulationArchiveMode, returnFiltersToArchive]);

    const clearQuestCategory = useCallback(() => {
        setActiveQuestCategory(null);
        returnFiltersToArchive(isQuestArchiveMode);
    }, [isQuestArchiveMode, returnFiltersToArchive]);

    const toggleQuestCategory = useCallback((category: QuestArchiveFilterValue) => {
        setActiveQuestCategory((current) => current === category ? null : category);
        returnFiltersToArchive(isQuestArchiveMode);
    }, [isQuestArchiveMode, returnFiltersToArchive]);

    const clearStatusScope = useCallback(() => {
        setActiveStatusScope(null);
        returnFiltersToArchive(isStatusArchiveMode);
    }, [isStatusArchiveMode, returnFiltersToArchive]);

    const toggleStatusScope = useCallback((scope: string) => {
        setActiveStatusScope((current) => current === scope ? null : scope);
        returnFiltersToArchive(isStatusArchiveMode);
    }, [isStatusArchiveMode, returnFiltersToArchive]);

    const clearTechFilters = useCallback(() => {
        setActiveTechFilters(EMPTY_TECH_ARCHIVE_FILTERS);
        returnFiltersToArchive(isTechArchiveMode);
    }, [isTechArchiveMode, returnFiltersToArchive]);

    const toggleTechFilter = useCallback((filterKey: TechArchiveFilterKey, value: string) => {
        setActiveTechFilters((current) => ({
            ...current,
            [filterKey]: current[filterKey] === value ? null : value,
        }));
        returnFiltersToArchive(isTechArchiveMode);
    }, [isTechArchiveMode, returnFiltersToArchive]);

    const clearTraitType = useCallback(() => {
        setActiveTraitType(null);
        returnFiltersToArchive(isTraitArchiveMode);
    }, [isTraitArchiveMode, returnFiltersToArchive]);

    const toggleTraitType = useCallback((type: TraitArchiveType) => {
        setActiveTraitType((current) => current === type ? null : type);
        returnFiltersToArchive(isTraitArchiveMode);
    }, [isTraitArchiveMode, returnFiltersToArchive]);

    const showEntryNav = activeKind !== ALL_CODEX_KIND && activeCategorySupportsBrowse;
    const returnToList = useCallback(() => {
        updateSelectedEntry(null, { category: activeKind });
    }, [activeKind, updateSelectedEntry]);
    const detailPaneRef = useCodexListPosition(activeKind, selectedEntryParam);

    const retryRouteEntries = useCallback(() => {
        if (activeKind === ALL_CODEX_KIND) {
            void loadEntries({ force: true });
            return;
        }

        void loadCategory(activeKind, { force: true });
    }, [activeKind, loadCategory, loadEntries]);

    return (
        <main className="codex-page">
            <h1 className="seo-hidden">
                Endless Legend 2 Codex, Encyclopedia, and Workshop Reference Explorer
            </h1>

            <section
                className="codex-surface"
                aria-labelledby={useCompactHeader ? undefined : "codex-page-title"}
                aria-label={useCompactHeader ? "Codex encyclopedia" : undefined}
            >
                <CodexTopPanel
                    activeKind={activeKind}
                    categoryShelfOptions={categoryShelfOptions}
                    enableCategoryShelf={!isOverviewState}
                    resultCount={filteredEntries.length}
                    searchSuggestions={autocompleteEntries}
                    searchValue={query}
                    totalSearchCount={totalEntryCount}
                    useCompactHeader={useCompactHeader}
                    onConfirmSearch={() => {
                        const firstVisibleEntry = filteredEntries[0];
                        if (firstVisibleEntry) {
                            selectEntry(firstVisibleEntry);
                        }
                    }}
                    onSearchChange={setQuery}
                    onSelectCategory={selectKind}
                    onSelectSearchSuggestion={(entry) => {
                        setQuery(entry.displayName);
                        selectEntry(entry);
                    }}
                />

                <div
                    className={`codex-workspace ${isOverviewState ? "codex-workspace--overview" : ""} ${
                        isFullWidthReferenceOverviewState ? "codex-workspace--referenceOverview" : ""
                    } ${
                        isActionArchiveMode ? "codex-workspace--actionArchive" : ""
                    } ${
                        isAbilityCatalogMode ? "codex-workspace--abilityCatalog" : ""
                    } ${
                        isDiplomacyArchiveMode ? "codex-workspace--diplomacyArchive" : ""
                    } ${
                        isDistrictArchiveMode ? "codex-workspace--districtArchive" : ""
                    } ${
                        isEquipmentArchiveMode ? "codex-workspace--equipmentArchive" : ""
                    } ${
                        isHeroArchiveMode ? "codex-workspace--heroArchive" : ""
                    } ${
                        isUnitArchiveMode ? "codex-workspace--unitArchive" : ""
                    } ${
                        isImprovementArchiveMode ? "codex-workspace--improvementArchive" : ""
                    } ${
                        isPopulationArchiveMode ? "codex-workspace--populationArchive" : ""
                    } ${
                        isQuestArchiveMode ? "codex-workspace--questArchive" : ""
                    } ${
                        isStatusArchiveMode ? "codex-workspace--statusArchive" : ""
                    } ${
                        isTechArchiveMode ? "codex-workspace--techArchive" : ""
                    } ${
                        isTraitArchiveMode ? "codex-workspace--traitArchive" : ""
                    }`}
                >
                    <CodexLeftPane
                        ref={resultListRef}
                        actionTotalCount={isActionArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        actionTypeFilter={activeActionType}
                        actionTypeOptions={actionTypeOptions}
                        activeFactFilters={activeFactFilters}
                        activeEquipmentFilters={activeEquipmentFilters}
                        activeHeroFilters={activeHeroFilters}
                        activeTechFilters={activeTechFilters}
                        activeUnitFilters={activeUnitFilters}
                        activeKind={activeKind}
                        activeKindLabel={activeKindLabel}
                        diplomacyCategoryFilter={activeDiplomacyCategory}
                        diplomacyCategoryOptions={diplomacyCategoryOptions}
                        diplomacyTotalCount={isDiplomacyArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        activeDistrictFilters={activeDistrictFilters}
                        districtFilterGroups={districtFilterGroups}
                        displayEntries={displayEntries}
                        equipmentFilterGroups={equipmentFilterGroups}
                        error={routeEntriesError}
                        filteredEntryCount={filteredEntries.length}
                        filterOptions={factFilterOptions}
                        heroFilterGroups={heroFilterGroups}
                        improvementCategoryFilter={activeImprovementCategory}
                        improvementCategoryOptions={improvementCategoryOptions}
                        improvementTotalCount={isImprovementArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        populationTypeFilter={activePopulationType}
                        populationTypeOptions={populationTypeOptions}
                        populationTotalCount={isPopulationArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        isActionArchiveMode={isActionArchiveMode}
                        isAbilityCatalogMode={isAbilityCatalogMode}
                        isDiplomacyArchiveMode={isDiplomacyArchiveMode}
                        isDistrictArchiveMode={isDistrictArchiveMode}
                        isEquipmentArchiveMode={isEquipmentArchiveMode}
                        isHeroArchiveMode={isHeroArchiveMode}
                        isImprovementArchiveMode={isImprovementArchiveMode}
                        isPopulationArchiveMode={isPopulationArchiveMode}
                        isQuestArchiveMode={isQuestArchiveMode}
                        isStatusArchiveMode={isStatusArchiveMode}
                        isTechArchiveMode={isTechArchiveMode}
                        isTraitArchiveMode={isTraitArchiveMode}
                        isUnitArchiveMode={isUnitArchiveMode}
                        isVisible={showResultsPane}
                        loading={routeEntriesLoading}
                        questCategoryFilter={activeQuestCategory}
                        questCategoryGroups={questCategoryGroups}
                        questTotalCount={isQuestArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        selectedEntryKey={selectedListItem?.entryKey ?? null}
                        statusScopeFilter={activeStatusScope}
                        statusScopeOptions={statusScopeOptions}
                        techFilterGroups={techFilterGroups}
                        traitTotalCount={isTraitArchiveMode ? searchFilteredEntries.length : filteredEntries.length}
                        traitTypeFilter={activeTraitType}
                        traitTypeOptions={traitTypeOptions}
                        unitFilterGroups={unitFilterGroups}
                        onClearActionType={clearActionType}
                        onClearDiplomacyCategory={clearDiplomacyCategory}
                        onClearDistrictFilters={clearDistrictFilters}
                        onClearFactFilters={clearFactFilters}
                        onClearEquipmentFilters={clearEquipmentFilters}
                        onClearHeroFilters={clearHeroFilters}
                        onClearUnitFilters={clearUnitFilters}
                        onClearImprovementCategory={clearImprovementCategory}
                        onClearPopulationType={clearPopulationType}
                        onClearQuestCategory={clearQuestCategory}
                        onClearStatusScope={clearStatusScope}
                        onClearTechFilters={clearTechFilters}
                        onClearTraitType={clearTraitType}
                        onSelectEntry={(entry) => selectEntry(entry)}
                        onToggleActionType={toggleActionType}
                        onToggleDiplomacyCategory={toggleDiplomacyCategory}
                        onToggleDistrictFilter={toggleDistrictFilter}
                        onToggleEquipmentFilter={toggleEquipmentFilter}
                        onToggleHeroFilter={toggleHeroFilter}
                        onToggleUnitFilter={toggleUnitFilter}
                        onToggleImprovementCategory={toggleImprovementCategory}
                        onTogglePopulationType={togglePopulationType}
                        onToggleQuestCategory={toggleQuestCategory}
                        onToggleStatusScope={toggleStatusScope}
                        onToggleTechFilter={toggleTechFilter}
                        onToggleTraitType={toggleTraitType}
                        onToggleFactFilter={toggleFactFilter}
                    />

                    <section
                        ref={detailPaneRef}
                        className="codex-detailPane"
                        aria-label={isOverviewState ? "Codex overview" : "Selected codex entry"}
                    >
                        <div className="codex-detailPane__body">
                            {routeEntriesLoading ? (
                                <section className="codex-detail codex-detail--empty" aria-live="polite">
                                    <div className="codex-sectionLabel">Codex entry</div>
                                    <h2 className="codex-detail__title">Loading {activeKindLabel}</h2>
                                    <p className="codex-detail__placeholder">
                                        The requested route will remain selected while its encyclopedia data loads.
                                    </p>
                                </section>
                            ) : routeEntriesError ? (
                                <section className="codex-detail codex-detail--empty" role="alert">
                                    <div className="codex-sectionLabel">Codex entry</div>
                                    <h2 className="codex-detail__title">Unable to load {activeKindLabel}</h2>
                                    <p className="codex-detail__placeholder">{routeEntriesError}</p>
                                    <button
                                        type="button"
                                        className="codex-detail__retry"
                                        onClick={retryRouteEntries}
                                    >
                                        Try again
                                    </button>
                                </section>
                            ) : isOverviewState ? (
                                <CodexOverview
                                    dataFreshness={dataFreshness}
                                    isLoading={isOverviewLoading}
                                    options={overviewOptions}
                                    onSelectKind={selectKind}
                                />
                            ) : selectedListItem && isCodexSummaryEntry(selectedListItem) ? (
                                <CodexSummaryDetail
                                    summaryEntry={selectedListItem}
                                    entries={summaryDetailEntries}
                                    allEntries={entries}
                                    titleRef={detailTitleRef}
                                    onSelectEntry={(entry) => selectEntry(entry)}
                                    titleOverride={abilityArchiveSummary?.title}
                                    contextOverride={abilityArchiveSummary?.context}
                                    searchQuery={deferredQuery}
                                    hasActiveFilters={hasActiveFactFilters || hasActiveDistrictFilters}
                                    richDistrictByKey={richDistrictByKey}
                                    rosterSort={rosterSort}
                                    onToggleRosterSort={toggleRosterSort}
                                />
                            ) : (
                                <>
                                    {showEntryNav && selectedEntry ? (
                                        <CodexEntryNav
                                            entries={filteredEntries}
                                            selectedEntryKey={selectedEntry.entryKey}
                                            listLabel={`All ${activeKindLabel}`}
                                            onBackToList={returnToList}
                                            onSelect={selectEntry}
                                        />
                                    ) : null}
                                    <CodexEntryDetail
                                        entry={selectedEntry}
                                        allEntries={entries}
                                        relatedEntries={resolvedRelatedEntries}
                                        relatedTargets={resolvedRelatedTargets}
                                        relatedEntriesLoading={relatedEntriesLoading}
                                        titleRef={detailTitleRef}
                                        onSelectRelated={(entry) => selectEntry(entry, "related")}
                                        onSelectRelatedIdentity={(identity) => selectIdentity(identity, "related")}
                                    />
                                </>
                            )}
                        </div>
                    </section>
                </div>
            </section>
        </main>
    );
}
