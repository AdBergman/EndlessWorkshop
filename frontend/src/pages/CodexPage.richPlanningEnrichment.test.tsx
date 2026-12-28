import { buildEntriesByKey,buildEntriesByKindKey } from "@/lib/codex/codexRefs";
import {
cleanupCodexPageStores,
resetCodexPageTestState,
richTech,
richUnit,
seedCodexEntries,
seedRichUnits
} from "@/pages/testUtils/codexPageHarness";
import { LocationProbe } from "@/pages/testUtils/codexPageTestUtils";
import { useCodexStore } from "@/stores/codexStore";
import { useTechStore } from "@/stores/techStore";
import { useUnitStore } from "@/stores/unitStore";
import type { CodexEntry } from "@/types/dataTypes";
import { cleanup,render,screen,waitFor,within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import CodexPage from "./CodexPage";

describe("CodexPage rich planning enrichment", () => {
    beforeEach(() => {
        resetCodexPageTestState();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
        cleanupCodexPageStores();
    });

    it("enriches Tech details with exact rich prerequisite links without changing archive rows", async () => {
        const user = userEvent.setup();
        const entries: CodexEntry[] = [
            {
                exportKind: "tech",
                entryKey: "Tech_Current",
                displayName: "Current Tech",
                descriptionLines: [],
                referenceKeys: [],
                facts: [
                    { label: "Era", value: "3" },
                    { label: "Quadrant", value: "Discovery" },
                ],
                sections: [{ title: "Effects", lines: ["+20 [ScienceColored] Science"] }],
            },
            {
                exportKind: "tech",
                entryKey: "Tech_Prereq",
                displayName: "Prerequisite Tech",
                descriptionLines: ["Required foundation."],
                referenceKeys: [],
                facts: [{ label: "Era", value: "2" }],
            },
            {
                exportKind: "tech",
                entryKey: "Tech_Exclusive",
                displayName: "Exclusive Tech",
                descriptionLines: ["An alternate path."],
                referenceKeys: [],
                facts: [{ label: "Era", value: "2" }],
            },
        ];

        seedCodexEntries(entries);
        useTechStore.getState().replaceTechs([
            richTech({
                techKey: "Tech_Current",
                prereq: "Tech_Prereq",
                excludes: "Tech_Exclusive",
            }),
        ]);

        render(
            <MemoryRouter initialEntries={["/codex?category=tech&entry=Tech_Current"]}>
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

        expect(await screen.findByRole("heading", { name: "Current Tech" })).toBeInTheDocument();

        const prerequisiteSection = screen.getByRole("region", { name: "Prerequisites" });
        expect(within(prerequisiteSection).getByText("Requires")).toBeInTheDocument();
        expect(within(prerequisiteSection).getByText("Exclusive with")).toBeInTheDocument();

        const prerequisiteLink = within(prerequisiteSection).getByRole("button", {
            name: "Open Prerequisite Tech in Codex",
        });
        expect(prerequisiteLink).toHaveTextContent("Prerequisite Tech");
        expect(within(prerequisiteSection).getByRole("button", {
            name: "Open Exclusive Tech in Codex",
        })).toHaveTextContent("Exclusive Tech");

        prerequisiteLink.focus();
        expect(await screen.findByRole("tooltip")).toHaveTextContent("Prerequisite Tech");
        expect(screen.getByRole("tooltip")).toHaveTextContent("Required foundation.");
        prerequisiteLink.blur();
        await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());

        await user.click(prerequisiteLink);
        expect(await screen.findByRole("heading", { name: "Prerequisite Tech" })).toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent("/codex?category=tech&entry=Tech_Prereq");

        await user.click(screen.getByRole("button", { name: "Tech" }));
        const techOverview = await screen.findByLabelText("Tech overview");
        expect(techOverview).toHaveTextContent("Current Tech");
        expect(within(techOverview).queryByText("Requires")).not.toBeInTheDocument();
        expect(within(techOverview).queryByText("Exclusive with")).not.toBeInTheDocument();
    });



    it("enriches Unit details with exact rich evolution links without changing archive rows", async () => {
        const user = userEvent.setup();
        const entries: CodexEntry[] = [
            {
                exportKind: "units",
                entryKey: "Unit_Current",
                displayName: "Current Unit",
                descriptionLines: [],
                referenceKeys: [],
                facts: [
                    { label: "Tier", value: "2" },
                    { label: "Class", value: "Infantry" },
                ],
                sections: [{ title: "Stats", lines: ["+120 [Health] Health"] }],
            },
            {
                exportKind: "units",
                entryKey: "Unit_Previous",
                displayName: "Previous Unit",
                descriptionLines: ["Earlier battlefield form."],
                referenceKeys: [],
                facts: [{ label: "Tier", value: "1" }],
                sections: [{ title: "Stats", lines: ["+80 [Health] Health"] }],
            },
            {
                exportKind: "units",
                entryKey: "Unit_Evolved",
                displayName: "Evolved Unit",
                descriptionLines: ["Later battlefield form."],
                referenceKeys: [],
                facts: [{ label: "Tier", value: "3" }],
                sections: [{ title: "Stats", lines: ["+180 [Health] Health"] }],
            },
            {
                exportKind: "abilities",
                entryKey: "Ability_HiddenHelper",
                displayName: "Hidden Helper Ability",
                descriptionLines: ["Internal helper."],
                referenceKeys: [],
            },
        ];

        seedCodexEntries(entries);
        seedRichUnits([
            richUnit({
                unitKey: "Unit_Current",
                previousUnitKey: "Unit_Previous",
                nextEvolutionUnitKeys: ["Unit_Evolved"],
                abilityKeys: ["Ability_HiddenHelper"],
            }),
        ]);

        render(
            <MemoryRouter initialEntries={["/codex?category=units&entry=Unit_Current"]}>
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

        expect(await screen.findByRole("heading", { name: "Current Unit" })).toBeInTheDocument();

        const evolutionSection = screen.getByRole("region", { name: "Evolution" });
        expect(within(evolutionSection).getByText("Previous")).toBeInTheDocument();
        expect(within(evolutionSection).getByText("Evolves into")).toBeInTheDocument();
        const previousLink = within(evolutionSection).getByRole("button", {
            name: "Open Previous Unit in Codex",
        });
        expect(previousLink).toHaveTextContent("Previous Unit");
        expect(within(evolutionSection).getByRole("button", {
            name: "Open Evolved Unit in Codex",
        })).toHaveTextContent("Evolved Unit");
        expect(evolutionSection).not.toHaveTextContent("Hidden Helper Ability");

        previousLink.focus();
        expect(await screen.findByRole("tooltip")).toHaveTextContent("Previous Unit");
        expect(screen.getByRole("tooltip")).toHaveTextContent("+80 Health");
        previousLink.blur();
        await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());

        await user.click(previousLink);
        expect(await screen.findByRole("heading", { name: "Previous Unit" })).toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent("/codex?category=units&entry=Unit_Previous");

        await user.click(screen.getByRole("button", { name: "Units" }));
        const unitsOverview = await screen.findByLabelText("Units overview");
        expect(unitsOverview).toHaveTextContent("Current Unit");
        expect(within(unitsOverview).queryByText("Previous")).not.toBeInTheDocument();
        expect(within(unitsOverview).queryByText("Evolves into")).not.toBeInTheDocument();
    });



    it("previews exact Tech unlock targets while keeping unresolved unlocks plain and Related Entries available", async () => {
        const user = userEvent.setup();
        const entries: CodexEntry[] = [
            {
                exportKind: "tech",
                entryKey: "Aspect_Technology_00",
                displayName: "Asceticism",
                kind: "Technology",
                category: "Development",
                descriptionLines: [],
                referenceKeys: [
                    "Faction_Aspect",
                    "Aspect_DistrictImprovement_01",
                    "Aspect_DistrictImprovement_RelatedOnly",
                ],
                facts: [
                    { label: "Kind", value: "Technology" },
                    { label: "Tier", value: "1" },
                    { label: "Faction", value: "Aspect" },
                    { label: "Era", value: "1" },
                    { label: "Quadrant", value: "Development" },
                ],
                sections: [
                    {
                        title: "Unlocks",
                        items: [
                            {
                                label: "Ascetic Existence",
                                referenceKey: "Aspect_DistrictImprovement_01",
                                facts: [{ label: "Unlock type", value: "Improvement unlock" }],
                            },
                            {
                                label: "Text-only Observatory",
                                facts: [{ label: "Unlock type", value: "Improvement unlock" }],
                            },
                            {
                                label: "Missing Improvement",
                                referenceKey: "Aspect_DistrictImprovement_Missing",
                                facts: [{ label: "Unlock type", value: "Improvement unlock" }],
                            },
                        ],
                    },
                    {
                        title: "Effects",
                        lines: ["+10 [DustColored] Dust on Capital"],
                    },
                ],
            },
            {
                exportKind: "improvements",
                entryKey: "Aspect_DistrictImprovement_01",
                displayName: "Ascetic Existence",
                category: "Industry",
                kind: "Improvement",
                descriptionLines: ["A focused capital improvement."],
                referenceKeys: [],
                facts: [
                    { label: "Category", value: "Industry" },
                    { label: "Kind", value: "Improvement" },
                ],
                sections: [{ title: "Effects", lines: ["+10 [DustColored] Dust on Capital"] }],
            },
            {
                exportKind: "improvements",
                entryKey: "Aspect_DistrictImprovement_RelatedOnly",
                displayName: "Related Workshop",
                category: "Industry",
                kind: "Improvement",
                descriptionLines: ["Related only."],
                referenceKeys: [],
                facts: [
                    { label: "Category", value: "Industry" },
                    { label: "Kind", value: "Improvement" },
                ],
                sections: [{ title: "Effects", lines: ["+2 [IndustryColored] Industry"] }],
            },
            {
                exportKind: "factions",
                entryKey: "Faction_Aspect",
                displayName: "Aspects",
                category: "Aspects",
                kind: "Faction",
                descriptionLines: ["Faction overview."],
                referenceKeys: [],
            },
        ];

        useCodexStore.setState({
            entries,
            entriesByKey: buildEntriesByKey(entries),
            entriesByKind: {
                tech: entries.filter((entry) => entry.exportKind === "tech"),
                improvements: entries.filter((entry) => entry.exportKind === "improvements"),
                factions: entries.filter((entry) => entry.exportKind === "factions"),
            },
            entriesByKindKey: buildEntriesByKindKey(entries),
            loading: false,
            error: null,
        });

        render(
            <MemoryRouter initialEntries={["/codex?category=tech&entry=Aspect_Technology_00"]}>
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

        expect(await screen.findByRole("heading", { name: "Asceticism" })).toBeInTheDocument();

        const unlockSummary = screen.getByRole("button", {
            name: "Ascetic Existence Industry / Improvement +10 Dust on Capital",
        });
        expect(unlockSummary).toHaveClass("codex-unlockTarget");
        expect(unlockSummary).toHaveTextContent("Ascetic Existence");
        expect(unlockSummary).toHaveTextContent("Industry / Improvement");
        expect(unlockSummary).toHaveTextContent("+10 Dust on Capital");
        expect(unlockSummary).not.toHaveTextContent("[DustColored]");
        unlockSummary.focus();
        expect(unlockSummary).toHaveFocus();

        expect(screen.getByRole("heading", { name: "Text-only Observatory" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /text-only observatory/i })).not.toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Missing Improvement" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /missing improvement/i })).not.toBeInTheDocument();

        const relatedSection = screen.getByRole("region", { name: /related entries/i });
        expect(within(relatedSection).getByRole("button", {
            name: /ascetic existence improvements/i,
        })).toBeInTheDocument();
        expect(within(relatedSection).getByRole("button", {
            name: /related workshop improvements/i,
        })).toBeInTheDocument();
        expect(within(relatedSection).getByRole("button", { name: /aspects factions/i })).toBeInTheDocument();

        await user.click(unlockSummary);
        expect(await screen.findByRole("heading", { name: "Ascetic Existence" })).toBeInTheDocument();
        expect(screen.getByTestId("location-probe")).toHaveTextContent("/codex?category=improvements&entry=Aspect_DistrictImprovement_01");
    });



    it("hides Tech prerequisite enrichment when rich data or exact target entries are unavailable", async () => {
        const entries: CodexEntry[] = [
            {
                exportKind: "tech",
                entryKey: "Tech_Current",
                displayName: "Current Tech",
                descriptionLines: ["A public technology."],
                referenceKeys: [],
            },
            {
                exportKind: "improvements",
                entryKey: "Tech_Missing",
                displayName: "Wrong Kind",
                descriptionLines: [],
                referenceKeys: [],
            },
        ];

        seedCodexEntries(entries);
        useTechStore.getState().replaceTechs([
            richTech({
                techKey: "Tech_Current",
                prereq: "Tech_Missing",
                excludes: "Tech_Exclusive_Missing",
            }),
        ]);

        render(
            <MemoryRouter initialEntries={["/codex?category=tech&entry=Tech_Current"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Current Tech" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Prerequisites" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /wrong kind/i })).not.toBeInTheDocument();

        useTechStore.getState().reset();
        cleanup();

        seedCodexEntries(entries);
        render(
            <MemoryRouter initialEntries={["/codex?category=tech&entry=Tech_Current"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Current Tech" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Prerequisites" })).not.toBeInTheDocument();
    });



    it("hides Unit rich enrichment when rich data or exact evolution targets are unavailable", async () => {
        const entries: CodexEntry[] = [
            {
                exportKind: "units",
                entryKey: "Unit_Current",
                displayName: "Current Unit",
                descriptionLines: ["A public unit."],
                referenceKeys: [],
            },
            {
                exportKind: "abilities",
                entryKey: "Unit_Missing",
                displayName: "Wrong Kind",
                descriptionLines: [],
                referenceKeys: [],
            },
        ];

        seedCodexEntries(entries);
        seedRichUnits([
            richUnit({
                unitKey: "Unit_Current",
                previousUnitKey: "Unit_Missing",
                nextEvolutionUnitKeys: ["Unit_Evolved_Missing"],
            }),
        ]);

        render(
            <MemoryRouter initialEntries={["/codex?category=units&entry=Unit_Current"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Current Unit" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Evolution" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /wrong kind/i })).not.toBeInTheDocument();

        useUnitStore.getState().reset();
        cleanup();

        seedCodexEntries(entries);
        render(
            <MemoryRouter initialEntries={["/codex?category=units&entry=Unit_Current"]}>
                <Routes>
                    <Route path="/codex" element={<CodexPage />} />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByRole("heading", { name: "Current Unit" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Evolution" })).not.toBeInTheDocument();
    });




});
