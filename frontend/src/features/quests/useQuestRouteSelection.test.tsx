import { act, renderHook } from "@testing-library/react";
import { useCallback, useState } from "react";
import { describe, expect, it } from "vitest";
import { Faction, type FactionInfo } from "@/types/dataTypes";
import type { QuestExplorerFilters } from "@/stores/questStore";
import type { QuestExplorerEntry } from "@/types/questTypes";
import { getQuestCategoryKey, questMatchesSelectedMajorFaction } from "./questCategories";
import { questEntry } from "./testUtils/questExplorerFixtures";
import { useQuestRouteSelection } from "./useQuestRouteSelection";

const entries: QuestExplorerEntry[] = [
    questEntry({ entryKey: "Quest_Kin", title: "Tide" }),
    questEntry({ entryKey: "Quest_KinLater", title: "Ebb" }),
    questEntry({
        entryKey: "Quest_Tahuk",
        title: "New Dawn",
        navigation: { factionKey: "Faction_Mukag", factionName: "Tahuk" },
    }),
    questEntry({ entryKey: "Quest_Minor", title: "A Special Crop", questType: "Minor Faction Quest" }),
    questEntry({
        entryKey: "Quest_Rogue",
        title: "The Emperor",
        navigation: { factionKey: null, factionName: null },
    }),
];

const kin: FactionInfo = { isMajor: true, enumFaction: Faction.KIN, minorName: null, uiLabel: "kin" };

function useHarness(initialRoute: string | null) {
    const [route, setRoute] = useState(initialRoute);
    const [filters, setAllFilters] = useState<QuestExplorerFilters>({ category: "faction", searchText: "" });
    const [selectedFaction, setSelectedFaction] = useState<FactionInfo>(kin);
    const [selectedEntryKey, setSelectedEntryKey] = useState<string | null>(null);
    const setFilters = useCallback((next: Partial<QuestExplorerFilters>) => (
        setAllFilters((current) => ({ ...current, ...next }))
    ), []);
    const visible = entries.filter((entry) => (
        getQuestCategoryKey(entry.questType) === filters.category
        && questMatchesSelectedMajorFaction(entry, selectedFaction)
        && entry.title.toLowerCase().includes(filters.searchText.toLowerCase())
    ));

    useQuestRouteSelection({
        loaded: true,
        requestedEntryKey: route,
        requestedEntry: entries.find((entry) => entry.entryKey === route) ?? null,
        selectedEntryKey,
        visibleEntryKeys: new Set(visible.map((entry) => entry.entryKey)),
        firstVisibleEntryKey: visible[0]?.entryKey ?? null,
        filters,
        selectedFaction,
        setFilters,
        setSelectedFaction,
        setSelectedEntryKey,
        replaceRoute: setRoute,
    });

    return { route, setRoute, filters, setFilters, selectedFaction, selectedEntryKey };
}

describe("useQuestRouteSelection", () => {
    it("opens a direct link to another scope and moves the scope to it", () => {
        const { result } = renderHook(() => useHarness("Quest_Minor"));

        expect(result.current).toMatchObject({ route: "Quest_Minor", selectedEntryKey: "Quest_Minor" });
        expect(result.current.filters.category).toBe("minorFaction");
    });

    it("opens a direct link to another faction and selects that faction", () => {
        const { result } = renderHook(() => useHarness("Quest_Tahuk"));

        expect(result.current).toMatchObject({ route: "Quest_Tahuk", selectedEntryKey: "Quest_Tahuk" });
        expect(result.current.selectedFaction.enumFaction).toBe(Faction.TAHUK);
    });

    it("opens a quest that belongs to no listed faction", () => {
        const { result } = renderHook(() => useHarness("Quest_Rogue"));

        expect(result.current).toMatchObject({ route: "Quest_Rogue", selectedEntryKey: "Quest_Rogue" });
    });

    it("clears a search that would hide the quest a back step returns to", () => {
        const { result } = renderHook(() => useHarness("Quest_KinLater"));
        act(() => result.current.setFilters({ searchText: "tide" }));
        expect(result.current).toMatchObject({ route: "Quest_Kin", selectedEntryKey: "Quest_Kin" });

        act(() => result.current.setRoute("Quest_KinLater"));

        expect(result.current).toMatchObject({ route: "Quest_KinLater", selectedEntryKey: "Quest_KinLater" });
        expect(result.current.filters.searchText).toBe("");
    });

    it("moves to the first listed quest when the reader changes the scope afterwards", () => {
        const { result } = renderHook(() => useHarness("Quest_Kin"));

        act(() => result.current.setFilters({ category: "minorFaction" }));

        expect(result.current).toMatchObject({ route: "Quest_Minor", selectedEntryKey: "Quest_Minor" });
    });
});
