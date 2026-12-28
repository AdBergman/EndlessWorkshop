import { buildEntriesByKey,buildEntriesByKindKey } from "@/lib/codex/codexRefs";
import {
cleanupCodexPageStores,
resetCodexPageTestState,
seedShallowReferenceLayoutEntries
} from "@/pages/testUtils/codexPageHarness";
import { LocationProbe } from "@/pages/testUtils/codexPageTestUtils";
import { useCodexStore } from "@/stores/codexStore";
import type { CodexEntry } from "@/types/dataTypes";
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



    it("renders Quests as an archive with a Quest Category rail and no Codex progression widget", async () => {
        const user = userEvent.setup();
        const questEntries: CodexEntry[] = [
            {
                exportKind: "quests",
                entryKey: "FactionQuest_LastLord_Chapter01_Step01",
                displayName: "A Fragile Dawn",
                category: "MajorFaction",
                kind: "Quest",
                descriptionLines: ["The Last Lords awaken."],
                referenceKeys: [
                    "Faction_LastLord",
                    "FactionQuest_LastLord_Chapter02_Step01",
                    "Equipment_Armor_03_Definition",
                ],
                facts: [
                    { label: "Kind", value: "Quest" },
                    { label: "Category", value: "MajorFaction" },
                    { label: "Chapter", value: "1" },
                    { label: "Mandatory", value: "Yes" },
                ],
                sections: [
                    { title: "Objective", lines: ["Secure the first Last Lords foothold."] },
                    {
                        title: "Rewards",
                        lines: ["Equipment reward: Archite Plate"],
                        items: [{
                            label: "Archite Plate",
                            referenceKey: "Equipment_Armor_03_Definition",
                        }],
                    },
                ],
            },
            {
                exportKind: "quests",
                entryKey: "FactionQuest_LastLord_Chapter02_Step01",
                displayName: "A Blighted Resurrection",
                category: "MajorFaction",
                kind: "Quest",
                descriptionLines: ["The resurrection begins."],
                referenceKeys: ["Faction_Necrophage", "FactionQuest_LastLord_Chapter03_Step01"],
                facts: [
                    { label: "Kind", value: "Quest" },
                    { label: "Category", value: "MajorFaction" },
                    { label: "Chapter", value: "2" },
                    { label: "Mandatory", value: "Yes" },
                ],
            },
            {
                exportKind: "quests",
                entryKey: "MinorFaction_GenericQuest_01",
                displayName: "Night Terrors",
                category: "MinorFaction",
                kind: "Quest",
                descriptionLines: ["Brutal attacks befall the settlement."],
                referenceKeys: [],
                facts: [
                    { label: "Kind", value: "Quest" },
                    { label: "Category", value: "MinorFaction" },
                    { label: "Mandatory", value: "Yes" },
                ],
            },
            {
                exportKind: "quests",
                entryKey: "Collectible_Quest_001",
                displayName: "A Bloody Trail",
                category: "Curiosity",
                kind: "Quest",
                descriptionLines: ["Follow the tracks."],
                referenceKeys: [],
                facts: [
                    { label: "Kind", value: "Quest" },
                    { label: "Category", value: "Curiosity" },
                    { label: "Mandatory", value: "Yes" },
                ],
            },
            {
                exportKind: "quests",
                entryKey: "AwakeningQuest_CustomFaction01_Step01",
                displayName: "Something on the Shore",
                category: "Awakening",
                kind: "Quest",
                descriptionLines: ["A strange traveler asks for help."],
                referenceKeys: [],
                facts: [
                    { label: "Kind", value: "Quest" },
                    { label: "Category", value: "Awakening" },
                    { label: "Mandatory", value: "Yes" },
                ],
            },
        ];
        const entries: CodexEntry[] = [
            ...questEntries,
            {
                exportKind: "factions",
                entryKey: "Faction_LastLord",
                displayName: "Last Lords",
                descriptionLines: ["A major faction."],
                referenceKeys: [],
            },
            {
                exportKind: "factions",
                entryKey: "Faction_Necrophage",
                displayName: "Necrophages",
                descriptionLines: ["A major faction."],
                referenceKeys: [],
            },
            {
                exportKind: "equipment",
                entryKey: "Equipment_Armor_03_Definition",
                displayName: "Archite Plate",
                descriptionLines: [],
                referenceKeys: [],
                sections: [{ title: "Effects", lines: ["+20 [Defense] Defense on Hero"] }],
            },
        ];

        useCodexStore.setState({
            entries,
            entriesByKey: buildEntriesByKey(entries),
            entriesByKind: {
                quests: questEntries,
                factions: entries.filter((entry) => entry.exportKind === "factions"),
                equipment: entries.filter((entry) => entry.exportKind === "equipment"),
            },
            entriesByKindKey: buildEntriesByKindKey(entries),
            loading: false,
            error: null,
        });

        render(
            <MemoryRouter initialEntries={["/codex?category=quests"]}>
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

        expect(await screen.findByRole("heading", { name: "All Quests" })).toBeInTheDocument();
        const questRail = screen.getByRole("complementary", { name: /quest archive filters/i });
        expect(questRail).toBeInTheDocument();
        expect(document.querySelector(".codex-workspace--questArchive")).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "All 5" })).toHaveAttribute("aria-pressed", "true");
        expect(within(questRail).getByRole("button", { name: "Major Faction 2" })).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "Minor Faction 1" })).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "Curiosity 1" })).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "Awakening 1" })).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "Last Lords 1" })).toBeInTheDocument();
        expect(within(questRail).getByRole("button", { name: "Necrophages 1" })).toBeInTheDocument();
        const summaryList = screen.getByLabelText("Quests overview");
        expect(within(summaryList).getByText("A Fragile Dawn")).toBeInTheDocument();
        expect(within(summaryList).getByText("Secure the first Last Lords foothold.")).toBeInTheDocument();
        expect(within(summaryList).getByText("Rewards: Equipment reward: Archite Plate")).toBeInTheDocument();
        expect(within(summaryList).getByRole("button", { name: /open archite plate in codex/i })).toBeInTheDocument();
        expect(within(summaryList).getByText("Night Terrors")).toBeInTheDocument();
        expect(within(summaryList).queryByText(/quest nodes/i)).not.toBeInTheDocument();
        expect(within(summaryList).queryByText("Major Faction / Chapter 1 / Mandatory")).not.toBeInTheDocument();

        await user.click(within(questRail).getByRole("button", { name: "Major Faction 2" }));

        expect(within(questRail).getByRole("button", { name: "Major Faction 2" })).toHaveAttribute("aria-pressed", "true");
        expect(within(summaryList).getByText("A Fragile Dawn")).toBeInTheDocument();
        expect(within(summaryList).queryByText("Night Terrors")).not.toBeInTheDocument();

        await user.click(within(questRail).getByRole("button", { name: "Last Lords 1" }));

        expect(within(questRail).getByRole("button", { name: "Last Lords 1" })).toHaveAttribute("aria-pressed", "true");
        expect(within(summaryList).getByText("A Fragile Dawn")).toBeInTheDocument();
        expect(within(summaryList).queryByText("A Blighted Resurrection")).not.toBeInTheDocument();

        await user.click(within(questRail).getByRole("button", { name: "All 5" }));

        const searchInput = screen.getByRole("combobox", { name: /search the encyclopedia/i });
        await user.type(searchInput, "resurrection");
        expect(within(questRail).getByRole("button", { name: "All 1" })).toBeInTheDocument();
        expect(within(summaryList).getByText("A Blighted Resurrection")).toBeInTheDocument();
        expect(within(summaryList).queryByText("A Fragile Dawn")).not.toBeInTheDocument();

        cleanup();
        useCodexStore.setState({
            entries,
            entriesByKey: buildEntriesByKey(entries),
            entriesByKind: {
                quests: questEntries,
                factions: entries.filter((entry) => entry.exportKind === "factions"),
                equipment: entries.filter((entry) => entry.exportKind === "equipment"),
            },
            entriesByKindKey: buildEntriesByKindKey(entries),
            loading: false,
            error: null,
        });

        render(
            <MemoryRouter initialEntries={["/codex?category=quests&entry=FactionQuest_LastLord_Chapter01_Step01"]}>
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

        expect(await screen.findByRole("heading", { name: "A Fragile Dawn" })).toBeInTheDocument();
        const detailPane = screen.getByLabelText("Selected codex entry");
        expect(within(detailPane).queryByText("Quest Progression")).not.toBeInTheDocument();
        expect(within(detailPane).getByText("Major Faction")).toBeInTheDocument();
        expect(within(detailPane).getByText("Chapter 1")).toBeInTheDocument();
        const relatedSection = await screen.findByRole("region", { name: /related entries/i });
        expect(within(relatedSection).getByRole("button", { name: /a blighted resurrection quest .* major faction .* chapter 2 .* mandatory/i }))
            .toBeInTheDocument();

        const detailQuestRail = screen.getByRole("complementary", { name: /quest archive filters/i });
        await user.click(within(detailQuestRail).getByRole("button", { name: "Minor Faction 1" }));

        expect(await screen.findByRole("heading", { name: "All Quests" })).toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent("/codex?category=quests");
        expect(within(screen.getByLabelText("Quests overview")).getByText("Night Terrors")).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "A Fragile Dawn" })).not.toBeInTheDocument();
    });



});
