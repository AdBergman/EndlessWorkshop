import { buildEntriesByKey,buildEntriesByKindKey } from "@/lib/codex/codexRefs";
import {
cleanupCodexPageStores,
resetCodexPageTestState,
seedActionArchiveEntries
} from "@/pages/testUtils/codexPageHarness";
import { LocationProbe } from "@/pages/testUtils/codexPageTestUtils";
import { useCodexStore } from "@/stores/codexStore";
import type { CodexEntry } from "@/types/dataTypes";
import { cleanup,render,screen,within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import CodexPage from "./CodexPage";

describe("CodexPage Action and Diplomacy archives", () => {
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

    it("adds an Action Type rail while preserving generic Action rows and detail behavior", async () => {
        const user = userEvent.setup();
        seedActionArchiveEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=actions"]}>
                <Routes>
                    <Route
                        path="/codex"
                        element={
                            <>
                                <LocationProbe />
                                <CodexPage />
                            </>
                        }
                    />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Actions" })).toBeInTheDocument();
        const actionRail = screen.getByRole("complementary", { name: /action archive filters/i });
        expect(actionRail).toBeInTheDocument();
        expect(screen.queryByRole("complementary", { name: /codex results/i })).not.toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--actionArchive")).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "All 6" })).toHaveAttribute("aria-pressed", "true");
        expect(within(actionRail).getByRole("button", { name: "Action 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Faction 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Empire 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Constructible 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Terraforming 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Army 1" })).toBeInTheDocument();
        const actionsOverview = screen.getByLabelText("Actions overview");
        expect(within(actionsOverview).getByText("Build Bridge")).toBeInTheDocument();
        expect(within(actionsOverview).getByText("Kin Build Chosen")).toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Money")).not.toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Action / Action")).not.toBeInTheDocument();

        await user.click(within(actionRail).getByRole("button", { name: "Faction 1" }));

        expect(within(actionRail).getByRole("button", { name: "Faction 1" })).toHaveAttribute("aria-pressed", "true");
        expect(await screen.findByRole("heading", { name: "All Actions" })).toBeInTheDocument();
        expect(within(screen.getByLabelText("Actions overview")).getByText("Kin Build Chosen")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Actions overview")).queryByText("Build Bridge")).not.toBeInTheDocument();

        await user.click(within(actionRail).getByRole("button", { name: "Faction 1" }));

        expect(within(actionRail).getByRole("button", { name: "All 6" })).toHaveAttribute("aria-pressed", "true");
        expect(within(screen.getByLabelText("Actions overview")).getByText("Build Bridge")).toBeInTheDocument();

        const searchInput = screen.getByRole("combobox", { name: /search the encyclopedia/i });
        await user.type(searchInput, "bridge");

        expect(within(actionRail).getByRole("button", { name: "All 1" })).toHaveAttribute("aria-pressed", "true");
        expect(within(actionRail).getByRole("button", { name: "Action 1" })).toBeInTheDocument();
        expect(within(actionRail).getByRole("button", { name: "Faction 0" })).toBeInTheDocument();
        expect(within(screen.getByLabelText("Actions overview")).getByText("Build Bridge")).toBeInTheDocument();
        expect(within(screen.getByLabelText("Actions overview")).queryByText("Kin Build Chosen")).not.toBeInTheDocument();

        cleanup();
        seedActionArchiveEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=actions&entry=ActionTypeBuildBridge"]}>
                <Routes>
                    <Route
                        path="/codex"
                        element={
                            <>
                                <LocationProbe />
                                <CodexPage />
                            </>
                        }
                    />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Build Bridge" })).toBeInTheDocument();
        const detailActionRail = screen.getByRole("complementary", { name: /action archive filters/i });

        await user.click(within(detailActionRail).getByRole("button", { name: "Faction 1" }));

        expect(await screen.findByRole("heading", { name: "All Actions" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Build Bridge" })).not.toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent("/codex?category=actions");
        expect(within(screen.getByLabelText("Actions overview")).getByText("Kin Build Chosen")).toBeInTheDocument();

        cleanup();
        seedActionArchiveEntries();

        render(
            <MemoryRouter initialEntries={["/codex?category=tech"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Tech" })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: /tech archive filters/i })).toBeInTheDocument();
    });

    it("keeps Action archive rows shallow while preserving detail mechanics and related modifiers", async () => {
        const user = userEvent.setup();
        const entries: CodexEntry[] = [
            {
                exportKind: "actions",
                entryKey: "ActionTypeBuildBridge",
                displayName: "Build Bridge",
                category: "Action",
                kind: "Action",
                descriptionLines: [],
                referenceKeys: ["ActionCostModifier_Test"],
                publicContextKeys: ["ActionCostModifier_Test"],
                facts: [
                    { label: "Kind", value: "Action" },
                    { label: "Category", value: "Action" },
                ],
                sections: [
                    {
                        title: "Action mechanics",
                        items: [
                            {
                                label: "Money cost multiplier",
                                facts: [
                                    { label: "Affected cost", value: "Money" },
                                    { label: "Modifier", value: "-100%" },
                                ],
                                lines: ["Modifier-heavy construction cost output."],
                            },
                        ],
                    },
                ],
            },
            {
                exportKind: "actions",
                entryKey: "ActionTypePublicEffect",
                displayName: "Public Effect Action",
                category: "Action",
                kind: "Action",
                descriptionLines: [],
                referenceKeys: [],
                facts: [
                    { label: "Kind", value: "Action" },
                    { label: "Category", value: "Action" },
                ],
                sections: [
                    {
                        title: "Effects",
                        lines: ["Creates a bridge over a river tile."],
                    },
                ],
            },
            {
                exportKind: "modifiers",
                entryKey: "ActionCostModifier_Test",
                displayName: "Action Cost Modifier Test",
                category: "Cost Modifier",
                kind: "Cost Modifier",
                descriptionLines: [],
                referenceKeys: [],
                facts: [
                    { label: "Kind", value: "Action Cost Modifier" },
                    { label: "Category", value: "Cost Modifier" },
                ],
                sections: [
                    {
                        title: "Modifier mechanics",
                        lines: ["Reduces the action Dust cost."],
                    },
                ],
            },
        ];

        useCodexStore.setState({
            entries,
            entriesByKey: buildEntriesByKey(entries),
            entriesByKind: {
                actions: entries.filter((entry) => entry.exportKind === "actions"),
                modifiers: entries.filter((entry) => entry.exportKind === "modifiers"),
            },
            entriesByKindKey: buildEntriesByKindKey(entries),
            loading: false,
            error: null,
        });

        render(
            <MemoryRouter initialEntries={["/codex?category=actions"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "All Actions" })).toBeInTheDocument();
        const actionsOverview = screen.getByLabelText("Actions overview");
        expect(within(actionsOverview).getByText("Build Bridge")).toBeInTheDocument();
        expect(within(actionsOverview).getByText("Public Effect Action")).toBeInTheDocument();
        expect(within(actionsOverview).getByText("Creates a bridge over a river tile.")).toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Money cost multiplier")).not.toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Modifier-heavy construction cost output.")).not.toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Action Cost Modifier Test")).not.toBeInTheDocument();
        expect(within(actionsOverview).queryByText("Money")).not.toBeInTheDocument();
        expect(within(getCategoryToolbar()).queryByRole("button", { name: /modifiers/i })).not.toBeInTheDocument();

        await user.click(within(actionsOverview).getByRole("button", { name: /build bridge/i }));

        expect(await screen.findByRole("heading", { name: "Build Bridge" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Action mechanics" })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Money cost multiplier" })).toBeInTheDocument();
        expect(screen.getByText("Modifier-heavy construction cost output.")).toBeInTheDocument();
        const relatedSection = screen.getByRole("region", { name: /related entries/i });
        expect(within(relatedSection).getByRole("button", { name: /action cost modifier test modifiers/i }))
            .toBeInTheDocument();
    });

    it("searches actions and diplomatic treaties through existing Codex search", async () => {
        const user = userEvent.setup();
        const entries: CodexEntry[] = [
            {
                exportKind: "actions",
                entryKey: "ActionTypeBuildBridge",
                displayName: "Build Bridge",
                descriptionLines: [],
                referenceKeys: [],
                facts: [{ label: "Kind", value: "Action" }],
                sections: [
                    {
                        title: "Action mechanics",
                        lines: [],
                        items: [
                            {
                                label: "Turn cost",
                                referenceKey: null,
                                facts: [{ label: "Cost", value: "2 turns" }],
                                lines: ["Builds a bridge over a river tile."],
                            },
                        ],
                    },
                ],
            },
            {
                exportKind: "diplomatictreaties",
                entryKey: "Declaration_JustifiedWar",
                displayName: "Justified War",
                descriptionLines: ["Declare a Justified War on this Empire for free."],
                referenceKeys: [],
                facts: [{ label: "Kind", value: "Diplomatic Treaty" }],
            },
        ];

        useCodexStore.setState({
            entries,
            entriesByKey: buildEntriesByKey(entries),
            entriesByKind: {
                actions: entries.filter((entry) => entry.exportKind === "actions"),
                diplomatictreaties: entries.filter((entry) => entry.exportKind === "diplomatictreaties"),
            },
            entriesByKindKey: buildEntriesByKindKey(entries),
            loading: false,
            error: null,
        });

        render(
            <MemoryRouter initialEntries={["/codex"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        const input = await screen.findByRole("combobox", { name: /search the encyclopedia/i });
        await user.type(input, "river tile");
        expect(await screen.findByRole("button", { name: /build bridge/i })).toBeInTheDocument();
        expect(input).toHaveAttribute("aria-autocomplete", "none");
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        expect(within(getCategoryToolbar()).getByRole("button", { name: /all/i }))
            .toHaveAttribute("aria-pressed", "true");

        await user.clear(input);
        await user.type(input, "justified");
        expect(await screen.findByRole("button", { name: /justified war/i })).toBeInTheDocument();
        const resultsPane = screen.getByRole("complementary", { name: /codex results/i });
        expect(within(resultsPane).getByText("Diplomacy")).toBeInTheDocument();

        await user.clear(input);
        await user.type(input, "ActionTypeBuildBridge");
        expect(await screen.findByRole("button", { name: /build bridge/i })).toBeInTheDocument();
        expect(within(resultsPane).getByText("Actions")).toBeInTheDocument();
    });
});
