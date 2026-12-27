import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { units as backendAnswer } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import type { Kind, Ref, Unit, UnitsAnswer } from "@/game/types";
import UnitsPage from "./UnitsPage";

const ref = (kind: Kind, name: string, key = name): Ref => ({ kind, key, name });

// The invented answer of the backend has no Necrophages. Only the keys of their two factions are real here: the page
// knows them.
const growers = ref("majorFaction", "Growers", "Faction_Necrophage");
const pruners = ref("majorFaction", "Pruners", "Faction_AlternateNecrophage");

function grown(name: string, faction: Ref, from?: string): Unit {
  const [any] = backendAnswer.units;
  return { ...any, ref: ref("unit", name), faction, tier: from ? 1 : 0, evolvesFrom: from ? ref("unit", from) : undefined };
}

const answer: UnitsAnswer = {
  ...backendAnswer,
  units: [
    ...backendAnswer.units,
    grown("Seed", growers),
    grown("Fern", growers, "Seed"),
    grown("Moss", growers, "Seed"),
    grown("Twig", pruners),
    grown("Branch", pruners, "Twig"),
  ],
};

const answers = vi.fn<(path: string) => Response | Promise<Response>>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answers.mockReset().mockImplementation(() => Response.json(answer));
  vi.stubGlobal("fetch", async (path: string) => answers(path));
  // jsdom has no dialogs yet.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    // A browser tells it a moment later.
    if (this.open) queueMicrotask(() => this.dispatchEvent(new Event("close")));
    this.open = false;
  };
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/units", element: <UnitsPage /> }], { initialEntries: [address] });
  await act(async () => render(<RouterProvider router={router} />));
  return router;
}

const click = (target: Element) => act(async () => userEvent.click(target));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const inspector = () => within(screen.getByRole("complementary", { name: "Unit inspector" }));
const shownUnits = () =>
  within(screen.getByRole("table", { name: "Unit archive" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getByRole("checkbox").getAttribute("aria-label"));

describe("the units page", () => {
  it("filters by faction, words and numbers, and keeps the filters in the address", async () => {
    const router = await openAt("/units");
    expect(shownUnits()).toHaveLength(10);

    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Lantern Guild"));
    expect(shownUnits()).toEqual([
      "Compare Beacon Lantern Guild",
      "Compare Lighthouse Lantern Guild",
      "Compare Spark Lantern Guild",
    ]);
    // An ability and the technology that opens a unit find it too.
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "ground lens"));
    expect(shownUnits()).toEqual(["Compare Beacon Lantern Guild"]);
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&q=ground+lens");

    await click(button("Reset"));
    await click(button(/^Stats/));
    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "1"));
    // The health of the lighthouse is not known, so nobody can say that it is enough.
    expect(shownUnits()).toHaveLength(9);
    expect(shownUnits()).not.toContain("Compare Lighthouse Lantern Guild");

    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "000"));
    expect(screen.getByText("No matches. Try fewer filters.")).toBeInTheDocument();
  });

  it("sorts in both directions, with unknown values last", async () => {
    await openAt("/units?faction=Faction_Lantern");
    await click(button(/^Health/));
    expect(shownUnits().map((name) => name?.split(" ")[1])).toEqual(["Spark", "Beacon", "Lighthouse"]);
    await click(button(/^Health/));
    expect(shownUnits().map((name) => name?.split(" ")[1])).toEqual(["Beacon", "Spark", "Lighthouse"]);
  });

  it("opens a unit, follows its evolution, and comes back", async () => {
    const router = await openAt("/units");
    await click(button("Spark"));
    expect(router.state.location.search).toBe("?open=Unit_Spark");
    expect(inspector().getByRole("heading", { name: "Spark" })).toBeInTheDocument();
    // The first price, and the later one of Era 3.
    expect(inspector().getByText("100 Labour")).toBeInTheDocument();
    expect(inspector().getByText("From Era 3")).toBeInTheDocument();
    expect(inspector().getByText("+1 Range on everybody")).toBeInTheDocument();

    await click(inspector().getByRole("button", { name: "Beacon ↗" }));
    expect(inspector().getByRole("heading", { name: "Beacon" })).toBeInTheDocument();
    expect(inspector().getByText(/lets you evolve into it/)).toBeInTheDocument();
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByRole("heading", { name: "Spark" })).toBeInTheDocument();

    await click(inspector().getByRole("button", { name: "Show the 10 units with Glow" }));
    expect(router.state.location.search).toContain("with=Ability_Glow");
  });

  it("gives the focus back to the name that opened the panel", async () => {
    await openAt("/units");
    await click(button("Heron"));
    await click(inspector().getByRole("button", { name: "Close inspector" }));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Heron")).toHaveFocus();
  });

  it("closes the panel with Escape, but not while typing", async () => {
    await openAt("/units?open=Unit_Heron");
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "x{Escape}"));
    expect(screen.getByRole("complementary", { name: "Unit inspector" })).toBeInTheDocument();
    await click(document.body);
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("covers the page with the panel in a narrow window", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const router = await openAt("/units");
    await click(button("Heron"));
    const panel = within(screen.getByRole("dialog", { name: "Unit inspector" }));
    await click(panel.getByRole("button", { name: "Close inspector" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("");
    expect(button("Heron")).toHaveFocus();
  });

  it("tells what the class does, once, and a price that is a rule", async () => {
    const [torchbearers] = backendAnswer.classes;
    const lamps = grown("Lamp", growers);
    const rule = { purpose: "recruit", rule: "40 + 10 × Lamp Posts", currency: ref("term", "Labour") } as const;
    answers.mockImplementation(() =>
      Response.json({
        ...answer,
        units: [{ ...lamps, costs: [rule], abilities: [ref("ability", "Shine")] }],
        abilities: [{ ref: ref("ability", "Shine"), effects: torchbearers.effects }],
      }),
    );
    await openAt("/units?open=Lamp");
    expect(inspector().getByRole("heading", { name: "Torchbearer" })).toBeInTheDocument();
    expect(inspector().getAllByText("Is seen from afar")).toHaveLength(1);
    expect(inspector().getByText("(40 + 10 × Lamp Posts) Labour")).toBeInTheDocument();
  });

  it("names the usual way to get a unit first", async () => {
    await openAt("/units?view=recruitment&q=drifter");
    // It also comes with a quest, but every player can win over the minor faction.
    expect(screen.getByRole("rowheader", { name: /Drifter/ }).parentElement).toHaveTextContent("Minor faction +2");
  });

  it("says what is not known, and never 0", async () => {
    await openAt("/units?open=Unit_Lighthouse");
    // Health, damage, defense, move and critical chance.
    expect(inspector().getAllByText("Not known")).toHaveLength(5);
    expect(inspector().getByText("9 Dust")).toBeInTheDocument();
    // No Era is given for it, so the panel does not speak of one.
    expect(inspector().queryByText("Available")).not.toBeInTheDocument();
  });

  it("compares with the first unit, or with the one that is chosen", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon,Unit_Lighthouse");
    const health = () => screen.getByRole("row", { name: /^Health/ });
    expect(health()).toHaveTextContent("Health3162+31Not known");

    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Beacon" }));
    expect(health()).toHaveTextContent("Health6231−31Not known");

    await click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls more health better and more upkeep worse", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Heron");
    expect(screen.getByText("+13")).toHaveAttribute("title", "Better");
    expect(screen.getByText("+2")).toHaveAttribute("title", "Worse");
  });

  it("keeps up to four units for a comparison, whatever the filters show", async () => {
    await openAt("/units");
    for (const name of ["Beacon", "Drifter", "Heron", "Seed"]) {
      await click(screen.getByRole("checkbox", { name: new RegExp(`^Compare ${name}`) }));
    }
    expect(screen.getByRole("checkbox", { name: "Compare Fern Growers" })).toBeDisabled();
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Pruners"));
    await click(button("Remove Heron from comparison"));
    await click(button("Compare (3)"));
    expect(screen.getByRole("dialog", { name: "Compare units" })).toHaveTextContent("Seed");
  });

  it("shows the evolution paths of both Necrophage factions", async () => {
    await openAt("/units?view=paths");
    const paths = (faction: string) =>
      within(screen.getByRole("table", { name: `Evolution paths of ${faction}` }))
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("button").map((stage) => stage.textContent));
    expect(paths("Growers")).toEqual([
      ["Seed", "Fern"],
      ["Seed", "Moss"],
    ]);
    await click(screen.getByRole("link", { name: "Pruners" }));
    expect(paths("Pruners")).toEqual([["Twig", "Branch"]]);
  });

  it.each([
    ["/units?faction=lantern&unitKey=Unit_Beacon", "?open=Unit_Beacon"],
    ["/units?unit=light-house&minor=1", "?open=Unit_Lighthouse"],
    ["/units?unit=sprout&origin=pruner", "?open=Sprout_2"],
    ["/units?unit=sprout", "?q=sprout"],
    ["/units?faction=reed", "?faction=Faction_Reed"],
    ["/units?faction=millers", ""],
  ])("still understands the old address %s", async (old, now) => {
    const sprouts = [grown("Sprout", growers), { ...grown("Sprout", pruners), ref: ref("unit", "Sprout", "Sprout_2") }];
    answers.mockImplementation(() => Response.json({ ...answer, units: [...answer.units, ...sprouts] }));
    const router = await openAt(old);
    expect(router.state.location.search).toBe(now);
  });

  it("says so when the unit of a link is gone", async () => {
    await openAt("/units?open=Unit_Candle");
    expect(inspector().getByText("This unit is not in the current game data.")).toBeInTheDocument();
  });

  it("can be used while the units are on the way", async () => {
    let arrive = (_: Response) => {};
    answers.mockImplementation(() => new Promise((resolve) => (arrive = resolve)));
    await openAt("/units");
    expect(screen.getByText("Loading units")).toBeInTheDocument();
    expect(screen.queryByText(/\d units/)).not.toBeInTheDocument();

    const search = screen.getByLabelText("Search units and abilities");
    await act(async () => userEvent.type(search, "kindle"));
    await act(async () => arrive(Response.json(answer)));
    expect(search).toBeInTheDocument();
    expect(search).toHaveFocus();
    expect(search).toHaveValue("kindle");
    expect(shownUnits()).toEqual(["Compare Spark Lantern Guild"]);
    expect(screen.getByText("1 / 10 units")).toBeInTheDocument();
  });

  it("tries again after a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementationOnce(() => new Response(null, { status: 503 }));
    await openAt("/units");
    expect(screen.getByRole("alert")).toHaveTextContent("The units could not be loaded.");
    await click(button("Try again"));
    expect(shownUnits()).toHaveLength(10);
  });

  it("asks for a preview when somebody rests on a link", async () => {
    await openAt("/units?open=Unit_Heron");
    answers.mockImplementation(() =>
      Response.json({ ref: ref("majorFaction", "Reed Folk"), effects: [{ text: [{ text: "Up before the birds" }] }] }),
    );
    await act(async () => userEvent.hover(inspector().getByRole("link", { name: "Reed Folk" })));
    expect(await screen.findByText("Up before the birds")).toBeInTheDocument();
    expect(answers).toHaveBeenLastCalledWith("/api/game/things/Faction_Reed/preview");
  });
});
