import {
cleanupCodexPageStores,
resetCodexPageTestState,
seedShallowReferenceLayoutEntries
} from "@/pages/testUtils/codexPageHarness";
import { cleanup,render,screen,within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import CodexPage from "./CodexPage";

describe("CodexPage reference domain archives", () => {
    beforeEach(() => {
        resetCodexPageTestState();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
        cleanupCodexPageStores();
    });



    it("adds a Trait Type rail while keeping Trait rows reference-focused", async () => {
        const user = userEvent.setup();
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=traits"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Traits" })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: /trait archive filters/i })).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--traitArchive")).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "All 2" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Faction 1" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Protectorate 1" })).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).getByText("Harmonious Tactics")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).getByText("Fierce Independence")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Faction 1" }));

        expect(screen.getByRole("button", { name: "Faction 1" })).toHaveAttribute("aria-pressed", "true");
        expect(await screen.findByRole("heading", { name: "All Traits" })).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).getByText("Harmonious Tactics")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).queryByText("Fierce Independence")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Faction 1" }));

        expect(screen.getByRole("button", { name: "All 2" })).toHaveAttribute("aria-pressed", "true");
        expect(within(screen.getByLabelText("Traits overview")).getByText("Fierce Independence")).toBeInTheDocument();

        const searchInput = screen.getByRole("combobox", { name: /search the encyclopedia/i });
        await user.type(searchInput, "Harmonious");

        expect(screen.getByRole("button", { name: "All 1" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Faction 1" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Protectorate 0" })).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).getByText("Harmonious Tactics")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).queryByText("Fierce Independence")).not.toBeInTheDocument();

        cleanup();
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=traits&entry=Trait_DaughterOfBor"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Fierce Independence" })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: /trait archive filters/i })).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Faction 1" }));

        expect(await screen.findByRole("heading", { name: "All Traits" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Fierce Independence" })).not.toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).getByText("Harmonious Tactics")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Traits overview")).queryByText("Fierce Independence")).not.toBeInTheDocument();

        cleanup();
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=tech"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Tech" })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: /tech archive filters/i })).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).not.toBeInTheDocument();

        cleanup();
        seedShallowReferenceLayoutEntries();

        render(
            <MemoryRouter
                initialEntries={[
                    "/codex?category=partnereffects&entry=PartnerEffect_Hydracorn_PartnerTrait01",
                ]}
            >
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Hopeless Romantic" })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: /codex results/i })).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--referenceOverview")).not.toBeInTheDocument();
    });
});
