import { useEffect, useRef } from "react";
import type { QuestExplorerFilters } from "@/stores/questStore";
import type { FactionInfo } from "@/types/dataTypes";
import type { QuestExplorerEntry } from "@/types/questTypes";
import { factionIdentityToken } from "@/utils/factionIdentity";
import { getQuestCategoryKey, majorFactionInfoForQuest } from "./questCategories";

type UseQuestRouteSelectionOptions = {
    loaded: boolean;
    requestedEntryKey: string | null;
    requestedEntry: QuestExplorerEntry | null;
    selectedEntryKey: string | null;
    visibleEntryKeys: ReadonlySet<string>;
    firstVisibleEntryKey: string | null;
    filters: QuestExplorerFilters;
    selectedFaction: FactionInfo;
    setFilters: (filters: Partial<QuestExplorerFilters>) => void;
    setSelectedFaction: (faction: FactionInfo) => void;
    setSelectedEntryKey: (entryKey: string | null) => void;
    replaceRoute: (entryKey: string) => void;
};

function filterSignature(filters: QuestExplorerFilters, faction: FactionInfo): string {
    return [
        filters.category,
        filters.searchText.trim(),
        factionIdentityToken(faction.factionKey ?? faction.enumFaction ?? faction.uiLabel),
    ].join("|");
}

/**
 * Keeps the open quest and the list filters in step. A quest named by the URL always opens, and the
 * filters move to show it; the selection only leaves it when the reader changes a filter afterwards.
 */
export function useQuestRouteSelection({
    loaded,
    requestedEntryKey,
    requestedEntry,
    selectedEntryKey,
    visibleEntryKeys,
    firstVisibleEntryKey,
    filters,
    selectedFaction,
    setFilters,
    setSelectedFaction,
    setSelectedEntryKey,
    replaceRoute,
}: UseQuestRouteSelectionOptions): void {
    const openedRef = useRef<{ entryKey: string; filters: string; settled: boolean } | null>(null);

    useEffect(() => {
        if (!loaded) return;

        if (!requestedEntryKey) {
            openedRef.current = null;
            if (!selectedEntryKey || !visibleEntryKeys.has(selectedEntryKey)) {
                setSelectedEntryKey(firstVisibleEntryKey);
            }
            return;
        }

        if (!requestedEntry) {
            openedRef.current = null;
            if (selectedEntryKey) setSelectedEntryKey(null);
            return;
        }

        const select = (entryKey: string | null) => {
            if (entryKey !== selectedEntryKey) setSelectedEntryKey(entryKey);
        };
        const currentFilters = filterSignature(filters, selectedFaction);
        const isVisible = visibleEntryKeys.has(requestedEntry.entryKey);

        if (isVisible) {
            openedRef.current = { entryKey: requestedEntryKey, filters: currentFilters, settled: true };
            select(requestedEntry.entryKey);
            return;
        }

        if (openedRef.current?.entryKey !== requestedEntryKey) {
            const nextFilters = { searchText: "", category: getQuestCategoryKey(requestedEntry.questType) };
            const nextFaction = majorFactionInfoForQuest(requestedEntry) ?? selectedFaction;
            openedRef.current = {
                entryKey: requestedEntryKey,
                filters: filterSignature(nextFilters, nextFaction),
                settled: false,
            };
            select(requestedEntry.entryKey);
            setFilters(nextFilters);
            if (nextFaction !== selectedFaction) setSelectedFaction(nextFaction);
            return;
        }

        if (openedRef.current.filters === currentFilters) {
            openedRef.current.settled = true;
            select(requestedEntry.entryKey);
            return;
        }
        if (!openedRef.current.settled) return;

        select(firstVisibleEntryKey);
        if (firstVisibleEntryKey) replaceRoute(firstVisibleEntryKey);
    }, [
        filters,
        firstVisibleEntryKey,
        loaded,
        replaceRoute,
        requestedEntry,
        requestedEntryKey,
        selectedEntryKey,
        selectedFaction,
        setFilters,
        setSelectedEntryKey,
        setSelectedFaction,
        visibleEntryKeys,
    ]);
}
