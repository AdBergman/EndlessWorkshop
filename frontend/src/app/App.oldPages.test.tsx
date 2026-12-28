import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { apiClient } from "@/api/apiClient";
import { payload as questPayload } from "@/features/quests/testUtils/questExplorerPageFixtures";
import { useCodexStore } from "@/stores/codexStore";
import { useDistrictStore } from "@/stores/districtStore";
import { useFactionSelectionStore } from "@/stores/factionSelectionStore";
import { useImprovementStore } from "@/stores/improvementStore";
import { useQuestStore } from "@/stores/questStore";
import { useTechPlannerStore } from "@/stores/techPlannerStore";
import { useTechStore } from "@/stores/techStore";
import type { CodexEntry } from "@/types/dataTypes";

vi.mock("@/api/apiClient", () => ({
    apiClient: {
        getDistricts: vi.fn(),
        getImprovements: vi.fn(),
        getTechs: vi.fn(),
        getUnits: vi.fn(),
        getCodex: vi.fn(),
        getCodexIdentities: vi.fn().mockResolvedValue([]),
        getCodexCategory: vi.fn(),
        getCodexSummary: vi.fn(),
        getQuestExplorer: vi.fn(),
        getDataFreshness: vi.fn(),
        getSavedBuild: vi.fn(),
        createSavedBuild: vi.fn(),
    },
}));

const mockedApiClient = vi.mocked(apiClient);

const codexEntries: CodexEntry[] = [
    {
        exportKind: "naturalwonders",
        entryKey: "NaturalWonder_SunkenArch",
        displayName: "Sunken Arch",
        descriptionLines: ["A gate that the sea took."],
        referenceKeys: [],
    },
];

describe("App route data hydration", () => {
    beforeEach(() => {
        useCodexStore.getState().reset();
        useDistrictStore.getState().reset();
        useImprovementStore.getState().reset();
        useQuestStore.getState().reset();
        useTechPlannerStore.getState().reset();
        useTechStore.getState().reset();
        useFactionSelectionStore.getState().reset();

        mockedApiClient.getDistricts.mockReset();
        mockedApiClient.getImprovements.mockReset();
        mockedApiClient.getTechs.mockReset();
        mockedApiClient.getUnits.mockReset();
        mockedApiClient.getCodex.mockReset();
        mockedApiClient.getCodexIdentities.mockReset();
        mockedApiClient.getCodexCategory.mockReset();
        mockedApiClient.getCodexSummary.mockReset();
        mockedApiClient.getQuestExplorer.mockReset();
        mockedApiClient.getDataFreshness.mockReset();
        mockedApiClient.getSavedBuild.mockReset();
        mockedApiClient.createSavedBuild.mockReset();

        mockedApiClient.getDistricts.mockResolvedValue([]);
        mockedApiClient.getImprovements.mockResolvedValue([]);
        mockedApiClient.getTechs.mockResolvedValue([]);
        mockedApiClient.getUnits.mockResolvedValue([]);
        mockedApiClient.getCodex.mockResolvedValue(codexEntries);
        mockedApiClient.getCodexIdentities.mockResolvedValue([]);
        mockedApiClient.getCodexCategory.mockResolvedValue(codexEntries);
        mockedApiClient.getCodexSummary.mockResolvedValue([
            { exportKind: "naturalwonders", count: 1 },
        ]);
        mockedApiClient.getQuestExplorer.mockResolvedValue(questPayload);
        mockedApiClient.getDataFreshness.mockResolvedValue({
            available: false,
            latestImportAtUtc: null,
            game: null,
            gameVersion: null,
            exporterVersion: null,
            exportedAtUtc: null,
            sourceLabel: null,
            importedFileCount: 0,
            importedKinds: [],
            note: null,
        });
    });

    function renderFromInfoRoute() {
        return render(
            <MemoryRouter initialEntries={["/info"]}>
                <AppRoutes />
            </MemoryRouter>
        );
    }

    it("loads codex summary data on the first Codex navigation instead of rendering a permanent empty result", async () => {
        const user = userEvent.setup();

        renderFromInfoRoute();

        await user.click(screen.getByRole("link", { name: "Codex" }));

        expect(await screen.findByRole("heading", { name: "Encyclopedia" })).toBeInTheDocument();
        expect((await screen.findAllByRole("button", { name: /wonders 1/i })).length).toBeGreaterThan(0);
        expect(mockedApiClient.getCodexSummary).toHaveBeenCalledTimes(1);
        expect(mockedApiClient.getCodex).not.toHaveBeenCalled();
    });

    it("hydrates direct Codex category routes before validating category availability", async () => {
        render(
            <MemoryRouter initialEntries={["/codex?category=naturalwonders"]}>
                <AppRoutes />
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Wonders" })).toBeInTheDocument();
        expect(screen.getByLabelText("Wonders overview")).toHaveTextContent("Sunken Arch");
        expect(mockedApiClient.getCodexCategory).toHaveBeenCalledWith("naturalwonders");
        expect(mockedApiClient.getCodex).not.toHaveBeenCalled();
    });

    it("loads quest explorer data on the first Quests navigation", async () => {
        const user = userEvent.setup();

        renderFromInfoRoute();

        await user.click(screen.getByRole("link", { name: "Quests" }));

        expect(await screen.findByRole("heading", { name: "Archive of the First Tide" })).toBeInTheDocument();
        expect(mockedApiClient.getQuestExplorer).toHaveBeenCalledTimes(1);
    });
});
