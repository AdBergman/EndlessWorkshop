import { apiClient } from "@/api/apiClient";
import {
    cleanupCodexPageStores,
    resetCodexPageTestState,
    richUnit,
    seedCodexEntries,
} from "@/pages/testUtils/codexPageHarness";
import { LocationProbe } from "@/pages/testUtils/codexPageTestUtils";
import { useCodexStore } from "@/stores/codexStore";
import type { CodexEntry } from "@/types/dataTypes";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import CodexPage from "./CodexPage";

const unit = (entryKey: string, displayName: string, health: number, referenceKeys: string[] = []): CodexEntry => ({
    exportKind: "units",
    entryKey,
    displayName,
    descriptionLines: [],
    referenceKeys,
    facts: [{ label: "Class", value: "Infantry" }],
    sections: [{ title: "Stats", lines: [`+${health} [Health] Health`] }],
});

const SHIELD_WALL: CodexEntry = {
    exportKind: "abilities",
    entryKey: "UnitAbility_ShieldWall",
    displayName: "Shield Wall",
    descriptionLines: ["Raises a wall of shields."],
    referenceKeys: [],
};

const UNITS = [
    unit("Unit_Archer", "Archer", 140, ["UnitAbility_ShieldWall"]),
    unit("Unit_Brute", "Brute", 300),
    unit("Unit_Cutter", "Cutter", 200),
];

function renderCodex(route: string) {
    return render(
        <MemoryRouter initialEntries={[route]}>
            <Routes>
                <Route path="/codex" element={<><LocationProbe /><CodexPage /></>} />
            </Routes>
        </MemoryRouter>
    );
}

const rowNames = () =>
    [...document.querySelectorAll(".codex-rosterRow .codex-summaryList__name")].map((name) => name.textContent);

describe("CodexPage unit list and entry navigation", () => {
    beforeEach(() => {
        resetCodexPageTestState();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        cleanupCodexPageStores();
    });

    it("sorts the list by a stat and returns to the original order", async () => {
        const user = userEvent.setup();
        seedCodexEntries(UNITS);
        renderCodex("/codex?category=units");

        await screen.findByRole("heading", { name: "All Units" });
        const header = screen.getByRole("group", { name: "Sort by stat" });
        const healthButton = () => within(header).getByRole("button", { name: /^Sort by Health/ });
        expect(rowNames()).toEqual(["Archer", "Brute", "Cutter"]);

        await user.click(healthButton());
        expect(rowNames()).toEqual(["Brute", "Cutter", "Archer"]);
        expect(healthButton()).toHaveAccessibleName("Sort by Health, high to low");

        await user.click(healthButton());
        expect(rowNames()).toEqual(["Archer", "Cutter", "Brute"]);

        await user.click(healthButton());
        expect(rowNames()).toEqual(["Archer", "Brute", "Cutter"]);
    });

    it("steps through entries in the order of the sorted list, by button and by arrow key", async () => {
        const user = userEvent.setup();
        seedCodexEntries(UNITS);
        renderCodex("/codex?category=units");

        await user.click(await screen.findByRole("button", { name: /^Sort by Health/ }));
        await user.click(screen.getByRole("button", { name: "Brute" }));

        const nav = await screen.findByRole("navigation", { name: "Entry navigation" });
        expect(nav).toHaveTextContent("1 of 3");
        expect(within(nav).getByRole("button", { name: "No previous entry" })).toBeDisabled();

        await user.click(within(nav).getByRole("button", { name: "Next entry: Cutter" }));
        expect(await screen.findByRole("heading", { name: "Cutter" })).toBeInTheDocument();

        fireEvent.keyDown(window, { key: "ArrowRight" });
        expect(await screen.findByRole("heading", { name: "Archer" })).toBeInTheDocument();

        fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowLeft" });
        expect(screen.getByRole("heading", { name: "Archer" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /All Units/ }));
        expect(await screen.findByRole("heading", { name: "All Units" })).toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent(/^\/codex\?category=units$/);
    });

    describe("opened directly, with nothing loaded", () => {
        beforeEach(() => {
            useCodexStore.getState().reset();
            vi.mocked(apiClient.getCodexSummary).mockResolvedValue([
                { exportKind: "abilities", count: 1 },
                { exportKind: "units", count: 3 },
            ]);
            vi.mocked(apiClient.getCodexIdentities).mockResolvedValue(
                [...UNITS, SHIELD_WALL].map(({ entryKey, displayName, exportKind }) => (
                    { entryKey, displayName, routeKind: exportKind }
                ))
            );
        });

        const mockCategories = () => vi.spyOn(apiClient, "getCodexCategory").mockImplementation((category) => (
            Promise.resolve(category === "units" ? UNITS : category === "abilities" ? [SHIELD_WALL] : [])
        ));

        it("shows a unit's evolutions and what its abilities do", async () => {
            mockCategories();
            const getFullCodex = vi.spyOn(apiClient, "getCodex");
            vi.spyOn(apiClient, "getUnits").mockResolvedValue([
                richUnit({ unitKey: "Unit_Archer", nextEvolutionUnitKeys: ["Unit_Brute"] }),
            ]);

            renderCodex("/codex?category=units&entry=Unit_Archer");

            const evolution = await screen.findByRole("region", { name: "Evolution" });
            expect(within(evolution).getByRole("button", { name: /Brute/ })).toBeInTheDocument();
            expect(evolution).toHaveTextContent("+160");
            expect(await screen.findByText("Raises a wall of shields.")).toBeInTheDocument();
            expect(getFullCodex).not.toHaveBeenCalled();
        });

        it("loads the categories a list prints names from", async () => {
            const getCategory = mockCategories();

            renderCodex("/codex?category=units");

            expect(await screen.findByRole("heading", { name: "All Units" })).toBeInTheDocument();
            await waitFor(() => expect(getCategory).toHaveBeenCalledWith("abilities"));
        });
    });
});
