import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { addressOf } from "@/app/addresses";
import { AppRoutes } from "@/app/App";
import { winning as backendAnswer } from "@/game/answers/winning";
import type { ThingAnswer } from "@/game/codexTypes";
import { forgetAll } from "@/game/load";
import type { WinningAnswer } from "@/game/winningTypes";

const answer = vi.fn<() => Response>();
/** A copy for a test to change. */
let winning: WinningAnswer;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  winning = structuredClone(backendAnswer);
  answer.mockReset().mockImplementation(() => Response.json(winning));
  // The kinds at the left come without their numbers here.
  vi.stubGlobal("fetch", async (address: string) => (address === "/api/game/codex" ? new Response(null, { status: 500 }) : answer()));
});

afterEach(() => vi.unstubAllGlobals());

const page = "/codex?view=winning";

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: ["/start", address], initialIndex: 1 });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("main");
  await act(async () => undefined);
  return () => router.state.location.pathname + router.state.location.search + router.state.location.hash;
}

/** What stands under a heading, up to the end of its part. */
const under = (name: string) => screen.getByRole("heading", { name }).parentElement!;
/** The cells of a row, without the name of the row. */
const cells = (table: string, row: string) =>
  within(within(screen.getByRole("table", { name: table })).getByRole("row", { name: new RegExp(`^${row}`) }))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);

describe("Victory", () => {
  it("says what each goal asks for, and what helps to plan for it", async () => {
    await openAt(page);
    expect(await screen.findByRole("heading", { level: 1, name: "Victory" })).toBeInTheDocument();
    // First how one wins at all, then the paths, and last what holds for all of them.
    expect(screen.getByRole("main")).toHaveTextContent(/ways to win: one of two paths \(Outshine, Outlast\).*Clear Sight.*Start/);
    expect(screen.getByRole("main")).toHaveTextContent(/after the second Tidefall, and can change it later\. Reach both goals and hold them for 8 turns/);
    expect(under("Clear Sight")).toHaveTextContent("Research 2 lenses.These count: Ground Lens, Twin Mirror");
    expect(under("Good Company")).toHaveTextContent("Sing with about 25 choirs of your neighbours.");
    expect(under("Torchlight")).toHaveTextContent("Base price of all 3: 18 Moths at Normal speed");
    expect(under("Outlast")).toHaveTextContent("While you follow this pathTorches for AllUnlocks the District Reed Torch");
  });

  it("says for whom a goal is harder or easier, and what quests can add, openly to whoever plays one of them", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Reed", name: "Reed Folk" } }));
    await openAt(page);
    expect(screen.getByRole("button", { name: "Faction exceptions" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Traits from quests" })).toHaveAttribute("aria-expanded", "false");
    expect(document.title).toBe("Victory conditions, how to win | Endless Legend 2");
    const goal = under("Good Company");
    expect(goal).toHaveTextContent("Every faction can destroy a Village and rebuild it");
    expect(goal).toHaveTextContent("Owl Court cannot Parley or Bribe");
    expect(goal).toHaveTextContent(
      "Reed Folk: Bribe for 25% less with Sweet Talk from the Quest A Lost Slipperrebuild for free with Sweet Talk from the Quest A Lost Slipper",
    );
    expect(goal).toHaveTextContent("Lantern Guild: Bribe for 25% less with Twin Mirror");
    expect(under("Outshine")).toHaveTextContent("Quests of the Lantern Guild can add: New Shoes (A Long Evening)");
    expect(under("Outlast")).not.toHaveTextContent("can add");
  });

  it("works out a goal for the map of the reader, and keeps it in the address", async () => {
    const address = await openAt(page);
    const goal = () => within(under("Good Company")).getByRole("status").textContent;
    expect(goal()).toBe("about 25");

    await userEvent.click(screen.getByRole("button", { name: "More Territories" }));
    expect(address()).toBe(`${page}&territories=110`);
    const empires = screen.getByRole("spinbutton", { name: "Major empires" });
    await userEvent.clear(empires);
    await userEvent.type(empires, "4");
    expect(address()).toBe(`${page}&territories=110&empires=4`);
    expect(goal()).toBe("about 29");

    // Nobody plays with 40. What was there before counts, and stands there again.
    await userEvent.type(empires, "0");
    await userEvent.tab();
    expect(empires).toHaveValue(4);
  });

  it("says which numbers the file does not have", async () => {
    winning.paths[0].conditions[1].byMap!.rule = null;
    winning.paths[1].conditions[1].monument!.price = null;
    winning.reckoning = null;
    winning.turnsToHold = null;
    await openAt(page);
    expect(await screen.findByRole("heading", { level: 1, name: "Victory" })).toBeInTheDocument();
    expect(under("Good Company")).toHaveTextContent("Sing with Not known choirs of your neighbours.");
    expect(under("Torchlight")).toHaveTextContent("Base price of all 3: Not known");
    expect(screen.getByText("Start").nextElementSibling).toHaveTextContent("Not known");
    expect(screen.queryByRole("group", { name: "Map" })).not.toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /^Turns to hold/ })).not.toBeInTheDocument();
  });

  it("tells which deeds come first, and what the first empire gets", async () => {
    await openAt(page);
    const rows = within(screen.getByRole("table", { name: "Deeds" })).getAllByRole("row").map((row) => row.textContent);
    expect(rows.slice(1)).toEqual([
      "First Tidefall",
      "First LightLight 12 Beacons.+1 Protectorate slot, 2 Heroes of level 8 to choose from",
      "Second Tidefall",
      "Second WindStay awake for 5 Nights.+1 Songs outside battle",
    ]);
  });

  it("compares the difficulties", async () => {
    await openAt(page);
    const row = (name: string) => cells("Difficulties", name);
    expect(row("Peace with the player")).toEqual(["The whole game", "Until turn 20", "None"]);
    expect(row("War planning")).toEqual(["Never", "From turn 20", "From the start"]);
    expect(row("Technologies")).toEqual(["No more than the player", "No limit", "No limit"]);
    expect(row("Territories")).toEqual(["No more than the player", "3 more than the player", "No limit"]);
    expect(row("Army target")).toEqual(["−60%", "–", "+25%"]);
    expect(row("Industry and Dust in Cities in Era 1 / 3 / 6")).toEqual(["–", "–", "+20 / +80 / +640%"]);
    expect(row("Influence in Cities")).toEqual(["−30%", "–", "+40 / +160 / +1280%"]);
    expect(row("Industry prices")).toEqual(["–", "–", "−20%"]);
    expect(row("Influence prices for Foundations")).toEqual(["–", "–", "−30%"]);
    expect(row("Upkeep of Units")).toEqual(["–", "–", "−2%and after each Tidefall −1.5% more"]);
    expect(row("AI Units")).toEqual([
      "−15% Damage and Health",
      "–",
      "+4% Damage, +5% Health, +7% Experienceand after each Tidefall +2% Damage, +6.5% Health, +9% Experience more",
    ]);
    expect(row("Player Units")).toEqual(["+25% Damage and Health, +40% Experience", "–", "–"]);
  });

  it("has the difficulties under each other on a phone, and opens the one that a link leads to", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openAt(`${page}#difficulty-Difficulty_Doze`);
    const name = await screen.findByRole("heading", { name: "Dozing" });
    expect(name).toHaveFocus();
    expect(name.closest("details")).toHaveAttribute("open");
    expect(name.closest("details")).toHaveTextContent(/^DozingNobody wakes you\.Peace with the player/);
  });

  it("compares the speeds", async () => {
    await openAt(page);
    const row = (name: string) => cells("Game speeds", name);
    expect(row("Last turn")).toEqual(["90 ", "180 The game's own text says 200"]);
    expect(row("Most prices")).toEqual(["× 1", "× 1.5"]);
    expect(screen.getByText("5 fixed prices")).toBeInTheDocument();
    expect(screen.getByText(/^Only the Reed Folk:/)).toHaveTextContent("A Reed Torch costs 3 Copper to blow out");
    expect(row("First Tidefall on Puddles")).toEqual(["5 to 6", "10 to 12"]);
    expect(row("Turns to hold")).toEqual(["8", "10"]);
    expect(under("Game speed")).toHaveTextContent("When the Tidefalls come on a map of the type Any is not known either.");
  });

  it("has the place that every link of the site leads to", async () => {
    const { paths, deeds } = backendAnswer;
    const address = await openAt(addressOf(deeds[1].ref)!);
    expect(await screen.findByRole("rowheader", { name: "Second Wind" })).toHaveFocus();
    expect(address()).toBe(`${page}#deed-Deed_Second`);
    for (const { ref } of [...paths, ...paths.flatMap(({ conditions }) => conditions), ...deeds]) {
      expect(document.getElementById(addressOf(ref)!.split("#")[1])).toHaveTextContent(ref.name);
    }
  });

  it("goes on to the entry of a goal that the standard game does not have", async () => {
    const riches: ThingAnswer = { ref: { kind: "victoryCondition", key: "Goal_Riches", name: "Riches" }, notInTheStandardGame: true };
    answer.mockImplementationOnce(() => Response.json(winning)).mockImplementation(() => Response.json(riches));
    const address = await openAt(`${page}#condition-Goal_Riches`);
    expect(await screen.findByText(/The standard game leaves this way to win out/)).toBeInTheDocument();
    expect(address()).toBe("/codex?view=entry&entry=Goal_Riches");
  });

  it("can be tried again when it could not be loaded, and then shows the place that was asked for", async () => {
    answer.mockImplementationOnce(() => new Response(null, { status: 500 }));
    await openAt(`${page}#speed`);
    expect(screen.getByRole("alert")).toHaveTextContent("The ways to win could not be loaded.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Game speed" })).toHaveFocus();
  });
});
