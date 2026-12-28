import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { apiClient } from "@/api/apiClient";
import { useCodexStore } from "@/stores/codexStore";
import { useTechStore } from "@/stores/techStore";
import type { CodexEntry } from "@/types/dataTypes";

vi.mock("@/api/apiClient", () => ({
    apiClient: {
        getTechs: vi.fn(),
        getUnits: vi.fn(),
        getCodex: vi.fn(),
        getCodexIdentities: vi.fn().mockResolvedValue([]),
        getCodexCategory: vi.fn(),
        getCodexSummary: vi.fn(),
        getDataFreshness: vi.fn(),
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
        useTechStore.getState().reset();

        mockedApiClient.getTechs.mockReset();
        mockedApiClient.getUnits.mockReset();
        mockedApiClient.getCodex.mockReset();
        mockedApiClient.getCodexIdentities.mockReset();
        mockedApiClient.getCodexCategory.mockReset();
        mockedApiClient.getCodexSummary.mockReset();
        mockedApiClient.getDataFreshness.mockReset();

        mockedApiClient.getTechs.mockResolvedValue([]);
        mockedApiClient.getUnits.mockResolvedValue([]);
        mockedApiClient.getCodex.mockResolvedValue(codexEntries);
        mockedApiClient.getCodexIdentities.mockResolvedValue([]);
        mockedApiClient.getCodexCategory.mockResolvedValue(codexEntries);
        mockedApiClient.getCodexSummary.mockResolvedValue([
            { exportKind: "naturalwonders", count: 1 },
        ]);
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

    function renderAt(address = "/info") {
        return render(
            <MemoryRouter initialEntries={[address]}>
                <AppRoutes />
            </MemoryRouter>
        );
    }

    it("still opens the old Codex at its address, with its summary and not as a permanent empty result", async () => {
        renderAt("/codex?old=1");

        expect(await screen.findByRole("heading", { name: "Encyclopedia" })).toBeInTheDocument();
        expect((await screen.findAllByRole("button", { name: /wonders 1/i })).length).toBeGreaterThan(0);
        expect(mockedApiClient.getCodexSummary).toHaveBeenCalledTimes(1);
        expect(mockedApiClient.getCodex).not.toHaveBeenCalled();
    });

    it("hydrates direct Codex category routes before validating category availability", async () => {
        render(
            <MemoryRouter initialEntries={["/codex?old=1&category=naturalwonders"]}>
                <AppRoutes />
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Wonders" })).toBeInTheDocument();
        expect(screen.getByLabelText("Wonders overview")).toHaveTextContent("Sunken Arch");
        expect(mockedApiClient.getCodexCategory).toHaveBeenCalledWith("naturalwonders");
        expect(mockedApiClient.getCodex).not.toHaveBeenCalled();
    });
});
