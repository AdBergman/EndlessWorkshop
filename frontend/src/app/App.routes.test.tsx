import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";

vi.mock("@/components/Seo/PageSeo", () => ({
    default: () => null,
}));

vi.mock("@/technologies/TechnologiesPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockTechnologiesRoute() {
        const location = useLocation();
        return <main data-testid="route-technologies">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockTechnologiesRoute,
    };
});

vi.mock("@/components/InfoPage/InfoPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockInfoRoute() {
        const location = useLocation();
        return <main data-testid="route-info">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockInfoRoute,
    };
});

vi.mock("@/report/ReportPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockReportRoute() {
        const location = useLocation();
        return <main data-testid="route-report">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockReportRoute,
    };
});

vi.mock("@/components/GameSummary/GameSummaryPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockSummaryRoute() {
        const location = useLocation();
        return <main data-testid="route-old-summary">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockSummaryRoute,
    };
});

vi.mock("@/factions/FactionsPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockFactionsRoute() {
        const location = useLocation();
        return <main data-testid="route-factions">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockFactionsRoute,
    };
});

vi.mock("@/factions/FactionPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockFactionRoute() {
        const location = useLocation();
        return <main data-testid="route-faction">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockFactionRoute,
    };
});

vi.mock("@/units/UnitsPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockUnitsRoute() {
        const location = useLocation();
        return <main data-testid="route-units">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockUnitsRoute,
    };
});

vi.mock("@/heroes/HeroesPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockHeroesRoute() {
        const location = useLocation();
        return <main data-testid="route-heroes">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockHeroesRoute,
    };
});

vi.mock("@/cities/CitiesPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockCitiesRoute() {
        const location = useLocation();
        return <main data-testid="route-cities">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockCitiesRoute,
    };
});

vi.mock("@/pages/CodexPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockCodexRoute() {
        const location = useLocation();
        return <main data-testid="route-codex">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockCodexRoute,
    };
});

vi.mock("@/codex/contents/ContentsPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockContentsRoute() {
        const location = useLocation();
        return <main data-testid="route-contents">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockContentsRoute,
    };
});

vi.mock("@/codex/entry/EntryPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
    function MockEntryRoute() {
        const location = useLocation();
        return <main data-testid="route-entry">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockEntryRoute,
    };
});

vi.mock("@/pages/ModsPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockModsRoute() {
        const location = useLocation();
        return <main data-testid="route-mods">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockModsRoute,
    };
});

vi.mock("@/quests/QuestsPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockQuestRoute() {
        const location = useLocation();
        return <main data-testid="route-quests">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockQuestRoute,
    };
});

vi.mock("@/components/AdminImport/AdminImportPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockAdminImportRoute() {
        const location = useLocation();
        return <main data-testid="route-admin-import">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockAdminImportRoute,
    };
});

function renderRoute(initialEntry: string) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <AppRoutes />
        </MemoryRouter>
    );
}

describe("the addresses of the site", () => {
    it.each([
        ["/", "route-units", "/units"],
        ["/factions", "route-factions"],
        ["/factions/Faction_Reed", "route-faction"],
        ["/tech", "route-technologies"],
        ["/tech?open=Tech_Rope", "route-technologies"],
        ["/units?faction=kin&unitKey=Unit_Kin_Root", "route-units"],
        ["/heroes?open=Hero_Ember", "route-heroes"],
        ["/cities?open=District_Works", "route-cities"],
        ["/codex?old=1", "route-codex"],
        // What has a page of its own is no longer in the Codex.
        ["/codex?category=districts&entry=District_Works", "route-cities", "/cities?view=districts&open=District_Works"],
        ["/codex?category=improvements", "route-cities", "/cities"],
        ["/codex?category=extractors&entry=Extractor_Salt", "route-cities", "/cities?view=resources&open=Extractor_Salt"],
        ["/codex?category=heroes&entry=Hero_Ember", "route-heroes", "/heroes?open=Hero_Ember"],
        ["/codex?category=equipment", "route-heroes", "/heroes?view=equipment"],
        ["/codex?category=factions", "route-factions", "/factions"],
        ["/codex?category=factions&entry=Faction_Reed", "route-faction", "/factions/Faction_Reed"],
        ["/codex?category=minorFactions", "route-factions", "/factions?view=minor"],
        ["/codex?category=minorfactions&entry=Minor_Bog", "route-faction", "/factions/Minor_Bog"],
        ["/codex?category=diplomatictreaties", "route-factions", "/factions?view=treaties"],
        ["/codex?category=diplomatictreaties&entry=Treaty_Bell", "route-factions", "/factions?view=treaties&open=Treaty_Bell"],
        ["/codex?category=traits", "route-contents", "/codex?kind=trait"],
        ["/codex?category=statuses&entry=Status_A", "route-entry", "/codex?view=entry&entry=Status_A"],
        ["/codex?entry=Trait_A", "route-entry", "/codex?view=entry&entry=Trait_A"],
        ["/codex?category=units&entry=Unit_A", "route-units", "/units?open=Unit_A"],
        ["/codex", "route-contents"],
        ["/codex?view=contents&q=x", "route-contents"],
        ["/quests/Quest_A", "route-quests"],
        ["/codex?category=quests", "route-quests", "/quests"],
        ["/codex?category=quests&entry=Quest_A", "route-quests", "/quests/Quest_A"],
        ["/summary", "route-report"],
        ["/summary?view=cities", "route-report"],
        ["/summary?old=1", "route-old-summary"],
        ["/mods", "route-mods"],
        ["/info", "route-info"],
        ["/admin/import?admin=1", "route-admin-import"],
        ["/?share=b1", "route-technologies", "/tech?share=b1"],
        ["/units?share=b1", "route-technologies", "/tech?share=b1"],
    ])("opens the right page for %s", async (initialEntry, testId, expectedEntry = initialEntry) => {
        renderRoute(initialEntry);

        expect(await screen.findByTestId(testId)).toHaveTextContent(expectedEntry);
    });

    it("leads to the new Codex from the header, and from an address with a slip", async () => {
        renderRoute("/info");
        const header = within(screen.getByRole("navigation", { name: "Main navigation" }));
        await act(async () => userEvent.click(header.getByRole("link", { name: "Codex" })));
        expect(await screen.findByTestId("route-contents")).toHaveTextContent("/codex");
        expect(header.getByRole("link", { name: "Codex" })).toHaveAttribute("aria-current", "page");

        renderRoute("/nothing-here");
        expect(screen.getByRole("link", { name: "Open the Codex" })).toHaveAttribute("href", "/codex");
    });
});
