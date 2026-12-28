import React, { useState } from "react";
import ActionArchiveRail from "@/components/Codex/ActionArchiveRail";
import AbilityArchiveRail from "@/components/Codex/AbilityArchiveRail";
import CodexResultList from "@/components/Codex/CodexResultList";
import DiplomacyArchiveRail from "@/components/Codex/DiplomacyArchiveRail";
import PopulationArchiveRail from "@/components/Codex/PopulationArchiveRail";
import QuestArchiveRail from "@/components/Codex/QuestArchiveRail";
import StatusArchiveRail from "@/components/Codex/StatusArchiveRail";
import TechArchiveRail from "@/components/Codex/TechArchiveRail";
import TraitArchiveRail from "@/components/Codex/TraitArchiveRail";
import UnitArchiveRail from "@/components/Codex/UnitArchiveRail";
import {
    type ActiveCodexFactFilters,
    type CodexFactFilterOption,
} from "@/lib/codex/codexAbilityArchiveFilters";
import type { StatusScopeFilterOption } from "@/lib/codex/codexStatusArchiveFilters";
import type {
    ActiveTechArchiveFilters,
    TechArchiveFilterGroup,
    TechArchiveFilterKey,
} from "@/lib/codex/codexTechArchiveFilters";
import type { TraitArchiveType, TraitTypeFilterOption } from "@/lib/codex/codexTraitArchiveFilters";
import type {
    ActiveUnitArchiveFilters,
    UnitArchiveFilterGroup,
    UnitArchiveFilterKey,
} from "@/lib/codex/codexUnitArchiveFilters";
import type { ActionArchiveType, ActionTypeFilterOption } from "@/lib/codex/codexActionArchiveFilters";
import type {
    PopulationArchiveFilterValue,
    PopulationTypeFilterOption,
} from "@/lib/codex/codexPopulationArchiveFilters";
import type {
    DiplomacyArchiveCategory,
    DiplomacyCategoryFilterOption,
} from "@/lib/codex/codexDiplomacyArchiveFilters";
import type {
    QuestArchiveFilterValue,
    QuestCategoryFilterGroup,
} from "@/lib/codex/codexQuestArchiveFilters";
import type { CodexListItem } from "@/lib/codex/codexPresentation";
import { ALL_CODEX_KIND } from "@/lib/codex/codexSearch";

type Props = {
    actionTotalCount: number;
    actionTypeFilter: ActionArchiveType | null;
    actionTypeOptions: readonly ActionTypeFilterOption[];
    activeFactFilters: ActiveCodexFactFilters;
    activeKind: string;
    activeKindLabel: string;
    diplomacyCategoryFilter: DiplomacyArchiveCategory | null;
    diplomacyCategoryOptions: readonly DiplomacyCategoryFilterOption[];
    diplomacyTotalCount: number;
    displayEntries: CodexListItem[];
    activeTechFilters: ActiveTechArchiveFilters;
    activeUnitFilters: ActiveUnitArchiveFilters;
    error: string | null;
    filteredEntryCount: number;
    filterOptions: readonly CodexFactFilterOption[];
    populationTypeFilter: PopulationArchiveFilterValue | null;
    populationTypeOptions: readonly PopulationTypeFilterOption[];
    populationTotalCount: number;
    isAbilityCatalogMode: boolean;
    isActionArchiveMode: boolean;
    isPopulationArchiveMode: boolean;
    isQuestArchiveMode: boolean;
    isDiplomacyArchiveMode: boolean;
    isStatusArchiveMode: boolean;
    isTechArchiveMode: boolean;
    isTraitArchiveMode: boolean;
    isUnitArchiveMode: boolean;
    isVisible: boolean;
    loading: boolean;
    selectedEntryKey: string | null;
    questCategoryFilter: QuestArchiveFilterValue | null;
    questCategoryGroups: readonly QuestCategoryFilterGroup[];
    questTotalCount: number;
    statusScopeFilter: string | null;
    statusScopeOptions: readonly StatusScopeFilterOption[];
    techFilterGroups: readonly TechArchiveFilterGroup[];
    traitTotalCount: number;
    traitTypeFilter: TraitArchiveType | null;
    traitTypeOptions: readonly TraitTypeFilterOption[];
    unitFilterGroups: readonly UnitArchiveFilterGroup[];
    onClearActionType: () => void;
    onClearFactFilters: () => void;
    onClearDiplomacyCategory: () => void;
    onClearUnitFilters: () => void;
    onClearPopulationType: () => void;
    onClearQuestCategory: () => void;
    onClearStatusScope: () => void;
    onClearTechFilters: () => void;
    onClearTraitType: () => void;
    onSelectEntry: (entry: CodexListItem) => void;
    onToggleActionType: (type: ActionArchiveType) => void;
    onToggleDiplomacyCategory: (category: DiplomacyArchiveCategory) => void;
    onToggleUnitFilter: (filterKey: UnitArchiveFilterKey, value: string) => void;
    onTogglePopulationType: (type: PopulationArchiveFilterValue) => void;
    onToggleQuestCategory: (category: QuestArchiveFilterValue) => void;
    onToggleStatusScope: (scope: string) => void;
    onToggleTechFilter: (filterKey: TechArchiveFilterKey, value: string) => void;
    onToggleTraitType: (type: TraitArchiveType) => void;
    onToggleFactFilter: (label: string, value: string) => void;
};

const CodexLeftPane = React.forwardRef<HTMLDivElement, Props>(function CodexLeftPane(
    {
        actionTotalCount,
        actionTypeFilter,
        actionTypeOptions,
        activeFactFilters,
        activeKind,
        activeKindLabel,
        activeTechFilters,
        activeUnitFilters,
        diplomacyCategoryFilter,
        diplomacyCategoryOptions,
        diplomacyTotalCount,
        displayEntries,
        error,
        filteredEntryCount,
        filterOptions,
        populationTypeFilter,
        populationTypeOptions,
        populationTotalCount,
        isAbilityCatalogMode,
        isActionArchiveMode,
        isDiplomacyArchiveMode,
        isPopulationArchiveMode,
        isQuestArchiveMode,
        isStatusArchiveMode,
        isTechArchiveMode,
        isTraitArchiveMode,
        isUnitArchiveMode,
        isVisible,
        loading,
        selectedEntryKey,
        questCategoryFilter,
        questCategoryGroups,
        questTotalCount,
        statusScopeFilter,
        statusScopeOptions,
        techFilterGroups,
        traitTotalCount,
        traitTypeFilter,
        traitTypeOptions,
        unitFilterGroups,
        onClearActionType,
        onClearDiplomacyCategory,
        onClearFactFilters,
        onClearUnitFilters,
        onClearPopulationType,
        onClearQuestCategory,
        onClearStatusScope,
        onClearTechFilters,
        onClearTraitType,
        onSelectEntry,
        onToggleActionType,
        onToggleDiplomacyCategory,
        onToggleUnitFilter,
        onTogglePopulationType,
        onToggleQuestCategory,
        onToggleStatusScope,
        onToggleTechFilter,
        onToggleTraitType,
        onToggleFactFilter,
    },
    resultListRef
) {
    const [filtersOpen, setFiltersOpen] = useState(false);

    if (!isVisible) return null;

    const isCatalog = isActionArchiveMode || isAbilityCatalogMode || isDiplomacyArchiveMode || isStatusArchiveMode || isTechArchiveMode || isTraitArchiveMode || isPopulationArchiveMode || isQuestArchiveMode || isUnitArchiveMode;

    return (
        <aside
            className={`codex-resultsPane ${isCatalog ? "codex-resultsPane--catalog" : ""} ${
                filtersOpen ? "is-filtersOpen" : ""
            }`}
            aria-label={
                isActionArchiveMode
                    ? "Action archive filters"
                    : isAbilityCatalogMode
                    ? "Ability catalog filters"
                    : isDiplomacyArchiveMode
                    ? "Diplomacy archive filters"
                    : isUnitArchiveMode
                        ? "Unit archive filters"
                    : isPopulationArchiveMode
                        ? "Population archive filters"
                    : isQuestArchiveMode
                        ? "Quest archive filters"
                    : isStatusArchiveMode
                        ? "Status archive filters"
                    : isTechArchiveMode
                        ? "Tech archive filters"
                    : isTraitArchiveMode
                        ? "Trait archive filters"
                        : "Codex results"
            }
        >
            {isCatalog ? (
                // Only shown on small screens, where the filters would push the list out of sight.
                <button
                    type="button"
                    className="codex-resultsPane__toggle"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen((open) => !open)}
                >
                    {filtersOpen ? "Hide filters" : "Show filters"}
                </button>
            ) : null}

            {!isCatalog ? (
                <div className="codex-resultsPane__header">
                    <div>
                        <div className="codex-sectionLabel">Results</div>
                        <div className="codex-resultsPane__title">
                            {activeKind === ALL_CODEX_KIND
                                ? "All encyclopedia entries"
                                : activeKindLabel}
                        </div>
                    </div>
                    <div className="codex-resultsPane__count">{filteredEntryCount}</div>
                </div>
            ) : null}

            {isActionArchiveMode ? (
                <ActionArchiveRail
                    activeType={actionTypeFilter}
                    options={actionTypeOptions}
                    totalCount={actionTotalCount}
                    onClearType={onClearActionType}
                    onToggleType={onToggleActionType}
                />
            ) : null}

            {isDiplomacyArchiveMode ? (
                <DiplomacyArchiveRail
                    activeCategory={diplomacyCategoryFilter}
                    options={diplomacyCategoryOptions}
                    totalCount={diplomacyTotalCount}
                    onClearCategory={onClearDiplomacyCategory}
                    onToggleCategory={onToggleDiplomacyCategory}
                />
            ) : null}

            {isAbilityCatalogMode ? (
                <AbilityArchiveRail
                    activeFilters={activeFactFilters}
                    filterOptions={filterOptions}
                    onClearFilters={onClearFactFilters}
                    onToggleFilter={onToggleFactFilter}
                />
            ) : null}

            {isQuestArchiveMode ? (
                <QuestArchiveRail
                    activeCategory={questCategoryFilter}
                    groups={questCategoryGroups}
                    totalCount={questTotalCount}
                    onClearCategory={onClearQuestCategory}
                    onToggleCategory={onToggleQuestCategory}
                />
            ) : null}

            {isUnitArchiveMode ? (
                <UnitArchiveRail
                    activeFilters={activeUnitFilters}
                    groups={unitFilterGroups}
                    onClearFilters={onClearUnitFilters}
                    onToggleFilter={onToggleUnitFilter}
                />
            ) : null}

            {isPopulationArchiveMode ? (
                <PopulationArchiveRail
                    activeType={populationTypeFilter}
                    options={populationTypeOptions}
                    totalCount={populationTotalCount}
                    onClearType={onClearPopulationType}
                    onToggleType={onTogglePopulationType}
                />
            ) : null}

            {isStatusArchiveMode ? (
                <StatusArchiveRail
                    activeScope={statusScopeFilter}
                    options={statusScopeOptions}
                    onClearScope={onClearStatusScope}
                    onToggleScope={onToggleStatusScope}
                />
            ) : null}

            {isTechArchiveMode ? (
                <TechArchiveRail
                    activeFilters={activeTechFilters}
                    groups={techFilterGroups}
                    onClearFilters={onClearTechFilters}
                    onToggleFilter={onToggleTechFilter}
                />
            ) : null}

            {isTraitArchiveMode ? (
                <TraitArchiveRail
                    activeType={traitTypeFilter}
                    options={traitTypeOptions}
                    totalCount={traitTotalCount}
                    onClearType={onClearTraitType}
                    onToggleType={onToggleTraitType}
                />
            ) : null}

            {!isCatalog ? (
                <CodexResultList
                    ref={resultListRef}
                    entries={displayEntries}
                    selectedEntryKey={selectedEntryKey}
                    loading={loading}
                    error={error}
                    showKind={activeKind === ALL_CODEX_KIND}
                    onSelect={onSelectEntry}
                />
            ) : null}
        </aside>
    );
});

export default CodexLeftPane;
