import { refreshStoresAfterAdminImport } from "./adminImportRefresh";
import { useCodexStore } from "@/stores/codexStore";
import { useQuestStore } from "@/stores/questStore";
import { useTechStore } from "@/stores/techStore";
import { useUnitStore } from "@/stores/unitStore";

vi.mock("@/stores/unitStore", () => ({
    useUnitStore: { getState: vi.fn() },
}));

vi.mock("@/stores/techStore", () => ({
    useTechStore: { getState: vi.fn() },
}));

vi.mock("@/stores/codexStore", () => ({
    useCodexStore: { getState: vi.fn() },
}));

vi.mock("@/stores/questStore", () => ({
    useQuestStore: { getState: vi.fn() },
}));

type MockedStoreHook = {
    getState: ReturnType<typeof vi.fn>;
};

const mockedUnitGetState = (useUnitStore as unknown as MockedStoreHook).getState;
const mockedTechGetState = (useTechStore as unknown as MockedStoreHook).getState;
const mockedCodexGetState = (useCodexStore as unknown as MockedStoreHook).getState;
const mockedQuestGetState = (useQuestStore as unknown as MockedStoreHook).getState;

describe("refreshStoresAfterAdminImport", () => {
    const refreshUnits = vi.fn();
    const refreshTechs = vi.fn();
    const loadEntries = vi.fn();
    const loadIdentities = vi.fn();
    const refreshQuestExplorer = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();

        mockedUnitGetState.mockReturnValue({ refreshUnits });
        mockedTechGetState.mockReturnValue({ refreshTechs });
        mockedCodexGetState.mockReturnValue({ loadEntries, loadIdentities });
        mockedQuestGetState.mockReturnValue({ refreshQuestExplorer });

        refreshUnits.mockResolvedValue(undefined);
        refreshTechs.mockResolvedValue(undefined);
        loadEntries.mockResolvedValue(undefined);
        loadIdentities.mockResolvedValue(undefined);
        refreshQuestExplorer.mockResolvedValue(undefined);
    });

    it.each([
        ["units", refreshUnits],
        ["techs", refreshTechs],
        ["quests", refreshQuestExplorer],
    ])("refreshes the %s store after a successful admin import", async (moduleId, refresh) => {
        await expect(refreshStoresAfterAdminImport(moduleId)).resolves.toEqual({ ok: true });

        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("force-loads codex entries and identities after codex import", async () => {
        await expect(refreshStoresAfterAdminImport("codex")).resolves.toEqual({ ok: true });

        expect(loadEntries).toHaveBeenCalledWith({ force: true });
        expect(loadIdentities).toHaveBeenCalledWith({ force: true });
    });

    it("reports refresh failures without throwing", async () => {
        refreshTechs.mockRejectedValue(new Error("backend unavailable"));

        await expect(refreshStoresAfterAdminImport("techs")).resolves.toEqual({
            ok: false,
            message: "backend unavailable",
        });
    });

    it("allows unknown modules as a no-op", async () => {
        await expect(refreshStoresAfterAdminImport("unknown")).resolves.toEqual({ ok: true });

        expect(refreshUnits).not.toHaveBeenCalled();
        expect(refreshTechs).not.toHaveBeenCalled();
        expect(loadEntries).not.toHaveBeenCalled();
        expect(refreshQuestExplorer).not.toHaveBeenCalled();
    });
});
