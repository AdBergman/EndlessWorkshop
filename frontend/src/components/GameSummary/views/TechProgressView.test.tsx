import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import TechProgressView from "@/components/GameSummary/views/TechProgressView";
import { loadEndGameReportFromText } from "@/features/endGame/import/endGameReportLoader";
import { technologies } from "@/game/answers/technologies";
import { forgetAll } from "@/game/load";
import { useEndGameReportStore } from "@/stores/endGameReportStore";

const today = technologies.technologies[0].ref;

const reportWith = (names: [key: string, name?: string][]) =>
    JSON.stringify({
        version: "1.0",
        generatedAtUtc: "2026-05-12T00:00:00Z",
        gameId: "test-game",
        allStats: {
            maxTurn: 12,
            game: { difficulty: "Hard", mapSize: "Small", gameSpeed: "Fast" },
            empires: [{ empireIndex: 0, factionKey: "kin", factionDisplayName: "Kin", perTurn: [] }],
            topScoreEmpire: 0,
            topScore: 100,
        },
        techOrder: {
            empireCount: 1,
            entryCount: names.length,
            entries: names.map(([technologyDefinitionName, technologyDisplayName], index) => ({
                empireIndex: 0,
                turn: 3 + index,
                technologyDefinitionName,
                technologyDisplayName,
            })),
        },
    });

const LocationProbe = () => {
    const location = useLocation();
    return (
        <div>
            <div data-testid="route">{location.pathname + location.search}</div>
        </div>
    );
};

describe("the technologies of a report", () => {
    const asked: string[] = [];
    let isBlocked = false;

    beforeEach(() => {
        forgetAll();
        asked.length = 0;
        isBlocked = false;
        vi.stubGlobal("fetch", async (address: string) => {
            asked.push(address);
            if (isBlocked) throw new TypeError("blocked");
            if (address === "/api/game/technologies") return Response.json(technologies);
            return Response.json({ Tech_Gone: "Old Torch" });
        });
        useEndGameReportStore.getState().clear();
    });

    afterEach(() => vi.unstubAllGlobals());

    const show = () =>
        render(
            <MemoryRouter initialEntries={["/summary"]}>
                <Routes>
                    <Route path="/summary" element={<TechProgressView />} />
                    <Route path="/tech" element={<LocationProbe />} />
                </Routes>
            </MemoryRouter>
        );

    it("have the name of the report, and ours only where it has none", async () => {
        const user = userEvent.setup();
        loadEndGameReportFromText(
            reportWith([
                [today.key, `%${today.key}Title`],
                ["Tech_Gone", " "],
                [technologies.technologies[1].ref.key, "What The Report Says"],
            ])
        );
        show();

        expect(await screen.findByText(today.name)).toBeInTheDocument();
        expect(screen.getByText("Old Torch")).toBeInTheDocument();
        expect(screen.getByText("What The Report Says")).toBeInTheDocument();

        await user.type(screen.getByLabelText("Filter techs"), "torch");
        expect(screen.getByText("Old Torch")).toBeInTheDocument();
        expect(screen.queryByText("What The Report Says")).not.toBeInTheDocument();
    });

    it("are all there when our names cannot be loaded", async () => {
        isBlocked = true;
        loadEndGameReportFromText(reportWith([["Necrophage_Technology_03"], ["Technology_Rope", "Rope"]]));
        show();

        await waitFor(() => expect(asked).toHaveLength(2));
        expect(screen.getByText("Necrophage Technology 3")).toBeInTheDocument();
        expect(screen.getByText("Rope")).toBeInTheDocument();
    });

    it("ask for nothing when the report has every name", () => {
        loadEndGameReportFromText(reportWith([["Technology_Rope", "Rope"]]));
        show();
        expect(asked).toEqual([]);
    });

    it("open as a plan in the order of the player", async () => {
        const user = userEvent.setup();
        loadEndGameReportFromText(reportWith([["Tech_B", "B"], ["Tech_A", "A"]]));
        show();

        await user.click(screen.getByRole("button", { name: "Open as a plan (Player)" }));

        expect(await screen.findByTestId("route")).toHaveTextContent("/tech?faction=kin&order=Tech_B+Tech_A");
    });
});
