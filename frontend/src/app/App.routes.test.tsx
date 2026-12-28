import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";

vi.mock("@/components/Seo/PageSeo", () => ({
    default: () => null,
}));

vi.mock("@/components/Tech/TechContainer", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockTechRoute() {
        const location = useLocation();
        return <main data-testid="route-tech">{`${location.pathname}${location.search}`}</main>;
    }

    return {
        default: MockTechRoute,
    };
});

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

vi.mock("@/components/GameSummary/GameSummaryPage", async () => {
    const { useLocation } = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

    function MockSummaryRoute() {
        const location = useLocation();
        return <main data-testid="route-summary">{`${location.pathname}${location.search}`}</main>;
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

vi.mock("@/pages/QuestExplorerPage", async () => {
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
        ["/factions/Faction_Reed", "route-factions"],
        ["/tech", "route-technologies"],
        ["/tech?open=Tech_Rope", "route-technologies"],
        // The old page still knows these.
        ["/tech?faction=kin&tech=Rope", "route-tech"],
        ["/tech?view=old", "route-tech"],
        ["/units?faction=kin&unitKey=Unit_Kin_Root", "route-units"],
        ["/heroes?open=Hero_Ember", "route-heroes"],
        ["/cities?open=District_Works", "route-cities"],
        ["/codex?entry=District_MarketSquare", "route-codex"],
        ["/quests?quest=Quest_A", "route-quests"],
        ["/quests/Quest_A?mode=lore", "route-quests"],
        ["/quests/Quest_A/Branch_A/step-1?mode=strategy", "route-quests"],
        ["/summary", "route-summary"],
        ["/mods", "route-mods"],
        ["/info", "route-info"],
        ["/admin/import?admin=1", "route-admin-import"],
        ["/?share=b1", "route-tech", "/tech?share=b1"],
        ["/units?share=b1", "route-tech", "/tech?share=b1"],
    ])("opens the right page for %s", async (initialEntry, testId, expectedEntry = initialEntry) => {
        renderRoute(initialEntry);

        expect(await screen.findByTestId(testId)).toHaveTextContent(expectedEntry);
    });
});
