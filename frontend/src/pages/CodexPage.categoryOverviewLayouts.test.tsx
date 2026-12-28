import {
cleanupCodexPageStores,
resetCodexPageTestState,
seedShallowReferenceLayoutEntries
} from "@/pages/testUtils/codexPageHarness";
import { useCodexStore } from "@/stores/codexStore";
import { cleanup,render,screen,waitFor,within } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import CodexPage from "./CodexPage";

describe("CodexPage category overview layouts", () => {
    beforeEach(() => {
        resetCodexPageTestState();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
        cleanupCodexPageStores();
    });

    function getCategoryToolbar() {
        return screen.getByRole("toolbar", { name: /filter codex by category/i });
    }

    it("uses a full-width shallow overview for partner and councilor effect category routes", async () => {
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=partnereffects"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Partner Effects" })).toBeInTheDocument();
        expect(screen.queryByRole("complementary", { name: /codex results/i })).not.toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).toBeInTheDocument();
        expect(within(getCategoryToolbar()).getByRole("button", { name: /partner effects/i }))
            .toHaveAttribute("aria-pressed", "true");
        expect(within(getCategoryToolbar()).queryByRole("button", { name: /modifiers/i }))
            .not.toBeInTheDocument();

        const partnerOverview = screen.getByLabelText("Partner Effects overview");
        expect(within(partnerOverview).getByText("Hero")).toBeInTheDocument();
        expect(within(partnerOverview).getByLabelText("Hopeless Romantic effects"))
            .toHaveTextContent("+1 Movement Points outside battle");
        expect(within(partnerOverview).getByRole("button", { name: /Source: Atea/i }))
            .toBeInTheDocument();

        cleanup();
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=counciloreffects"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Councilor Effects" })).toBeInTheDocument();
        expect(screen.queryByRole("complementary", { name: /codex results/i })).not.toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).toBeInTheDocument();
        expect(within(getCategoryToolbar()).getByRole("button", { name: /councilor effects/i }))
            .toHaveAttribute("aria-pressed", "true");

        const councilorOverview = screen.getByLabelText("Councilor Effects overview");
        expect(within(councilorOverview).getByText("Defense")).toBeInTheDocument();
        expect(within(councilorOverview).getByLabelText("Travels Well effects"))
            .toHaveTextContent("+100% Health Regeneration in Guard stance");
        expect(within(councilorOverview).getByRole("button", { name: /Source: Atea/i }))
            .toBeInTheDocument();
    });



    it("requests only the active category when entries are not cached", async () => {
        const originalLoadCategory = useCodexStore.getState().loadCategory;
        const originalLoadSummary = useCodexStore.getState().loadSummary;
        const loadCategory = vi.fn().mockResolvedValue(undefined);
        const loadSummary = vi.fn().mockResolvedValue(undefined);

        useCodexStore.setState({
            entries: [],
            entriesByKey: {},
            entriesByKind: {},
            entriesByKindKey: {},
            categorySummaries: [],
            loading: false,
            error: null,
            fullLoaded: false,
            categoryLoadStates: {},
            summaryLoaded: false,
            summaryLoading: false,
            summaryError: null,
            lastLoadedAt: undefined,
            loadCategory,
            loadSummary,
        });

        try {
            render(
                <MemoryRouter initialEntries={["/codex?category=districts"]}>
                    <Routes>
                        <Route path="/codex" element={<CodexPage />} />
                    </Routes>
                </MemoryRouter>
            );

            await waitFor(() => {
                expect(loadCategory).toHaveBeenCalledWith("districts");
            });
            expect(loadSummary).toHaveBeenCalledTimes(1);
        } finally {
            useCodexStore.setState({
                loadCategory: originalLoadCategory,
                loadSummary: originalLoadSummary,
            });
        }
    });




});
