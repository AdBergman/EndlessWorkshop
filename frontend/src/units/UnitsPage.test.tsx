import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { forgetAll } from "@/game/load";
import type { Kind, Ref, Unit, UnitsAnswer } from "@/game/types";
import UnitsPage from "./UnitsPage";

/* All units here are invented. Only the keys of the two Necrophage factions are real: the page knows them. */

const ref = (kind: Kind, name: string, key = name.replaceAll(" ", "_")): Ref => ({ kind, key, name });

const bakers = ref("majorFaction", "Bakers");
const growers = ref("majorFaction", "Growers", "Faction_Necrophage");
const pruners = ref("majorFaction", "Pruners", "Faction_AlternateNecrophage");
const flour = ref("resource", "Flour");
const crumbs = ref("ability", "Crumbs");

function unit(name: string, faction: Ref | undefined, own: Partial<Unit> & { health?: number } = {}): Unit {
  const { health = 100, ...rest } = own;
  return {
    ref: ref("unit", name),
    faction,
    unitClass: ref("unitClass", "Oven"),
    tier: 0,
    combat: { health, damageMin: 5, damageMax: 9, defense: 2, criticalChance: 0.05, movement: 3 },
    range: 1,
    upkeep: 4,
    fromTheStart: true,
    costs: [],
    abilities: [],
    sources: [],
    ...rest,
  };
}

const grownFrom = (name: string) => ({ evolvesFrom: ref("unit", name), tier: 1 });

const answer: UnitsAnswer = {
  units: [
    unit("Bun", bakers, {
      health: 90,
      abilities: [crumbs],
      fromTheStart: false,
      era: 2,
      costs: [
        { purpose: "recruit", amount: 150, currency: flour, fromEra: 2 },
        { purpose: "recruit", amount: 240, currency: flour, fromEra: 4 },
      ],
      sources: [{ way: "technology", from: ref("technology", "Yeast"), opens: "build", sometimes: false, onlyFor: [] }],
    }),
    unit("Loaf", bakers, { health: 200, ...grownFrom("Bun"), abilities: [crumbs] }),
    unit("Ghost of a Loaf", undefined, { combat: null, upkeep: null }),
    unit("Rye", bakers, { health: 35, unitClass: ref("unitClass", "Field") }),
    unit("Seed", growers),
    unit("Fern", growers, grownFrom("Seed")),
    unit("Moss", growers, grownFrom("Seed")),
    unit("Twig", pruners),
    unit("Branch", pruners, grownFrom("Twig")),
  ],
  abilities: [{ ref: crumbs, effects: [{ text: [{ text: "+2 Birds" }] }] }],
};

const answers = vi.fn<(path: string) => Response>();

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
    this.open = false;
    this.dispatchEvent(new Event("close"));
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
  it("filters by faction, class, number and words, and keeps the filters in the address", async () => {
    const router = await openAt("/units");
    expect(shownUnits()).toHaveLength(9);

    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Bakers"));
    expect(shownUnits()).toEqual(["Compare Bun Bakers", "Compare Loaf Bakers", "Compare Rye Bakers"]);

    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "crumbs"));
    expect(shownUnits()).toEqual(["Compare Bun Bakers", "Compare Loaf Bakers"]);
    expect(router.state.location.search).toBe("?faction=Bakers&q=crumbs");

    await click(button("Reset"));
    await click(button(/^Stats/));
    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "1"));
    // The ghost has no known health, so it cannot be said to have enough.
    expect(shownUnits()).toHaveLength(8);
    expect(shownUnits()).not.toContain("Compare Ghost of a Loaf");

    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "000"));
    expect(screen.getByText("No matches. Try fewer filters.")).toBeInTheDocument();
  });

  it("sorts in both directions, with unknown values last", async () => {
    await openAt("/units?q=loaf");
    await click(button(/^Health/));
    expect(shownUnits()).toEqual(["Compare Loaf Bakers", "Compare Ghost of a Loaf"]);
    await click(button(/^Health/));
    expect(shownUnits()).toEqual(["Compare Loaf Bakers", "Compare Ghost of a Loaf"]);
  });

  it("opens a unit, follows its evolution, and comes back", async () => {
    const router = await openAt("/units");
    await click(button("Bun"));
    expect(router.state.location.search).toBe("?open=Bun");
    expect(inspector().getByRole("heading", { name: "Bun" })).toBeInTheDocument();
    expect(inspector().getByText("150 Flour")).toBeInTheDocument();
    expect(inspector().getByText("From Era 4")).toBeInTheDocument();
    expect(inspector().getByText(/can then be built/)).toBeInTheDocument();
    expect(inspector().getByText("+2 Birds")).toBeInTheDocument();

    await click(inspector().getByRole("button", { name: "Loaf ↗" }));
    expect(inspector().getByRole("heading", { name: "Loaf" })).toBeInTheDocument();
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByRole("heading", { name: "Bun" })).toBeInTheDocument();

    await click(inspector().getByRole("button", { name: "Show the 2 units with Crumbs" }));
    expect(shownUnits()).toEqual(["Compare Bun Bakers", "Compare Loaf Bakers"]);
  });

  it("says what is not known, and never 0", async () => {
    await openAt("/units?open=Ghost_of_a_Loaf");
    // Health, damage, defense, move, critical chance and upkeep.
    expect(inspector().getAllByText("Not known")).toHaveLength(6);
    expect(inspector().queryByText("0")).not.toBeInTheDocument();
    // It has no price and no faction, so the panel does not speak of them.
    expect(inspector().queryByText("First price")).not.toBeInTheDocument();
  });

  it("compares with the first unit, or with the one that is chosen", async () => {
    await openAt("/units?compare=Bun,Loaf,Ghost_of_a_Loaf");
    const health = () => screen.getByRole("row", { name: /^Health/ });
    expect(health()).toHaveTextContent("Health90200+110Not known");

    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Loaf" }));
    expect(health()).toHaveTextContent("Health20090−110Not known");

    await click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps up to four units for a comparison, whatever the filters show", async () => {
    await openAt("/units");
    for (const name of ["Bun", "Loaf", "Rye", "Seed"]) {
      await click(screen.getByRole("checkbox", { name: new RegExp(`^Compare ${name} `) }));
    }
    expect(screen.getByRole("checkbox", { name: "Compare Fern Growers" })).toBeDisabled();
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Pruners"));
    await click(button("Remove Rye from comparison"));
    await click(button("Compare (3)"));
    expect(screen.getByRole("dialog", { name: "Compare units" })).toHaveTextContent("Seed");
  });

  it("shows the evolution paths of both Necrophage factions", async () => {
    await openAt("/units?view=paths");
    const paths = (faction: string) =>
      within(screen.getByRole("table", { name: `Evolution paths of ${faction}` }))
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.textContent);
    expect(paths("Growers")).toEqual(["SeedFern", "SeedMoss"]);
    await click(screen.getByRole("link", { name: "Pruners" }));
    expect(paths("Pruners")).toEqual(["TwigBranch"]);
  });

  it.each([
    ["/units?faction=bakers&unitKey=Loaf", "?open=Loaf"],
    ["/units?unit=ghost-of-a-loaf&minor=1", "?open=Ghost_of_a_Loaf"],
    ["/units?unit=sprout&faction=pruner", "?open=Sprout_2"],
    ["/units?unit=sprout", "?q=sprout"],
    ["/units?faction=baker", "?faction=Bakers"],
    ["/units?faction=millers", ""],
  ])("still understands the old address %s", async (old, now) => {
    const sprouts = [unit("Sprout", growers), { ...unit("Sprout", pruners), ref: ref("unit", "Sprout", "Sprout_2") }];
    answers.mockImplementation(() => Response.json({ ...answer, units: [...answer.units, ...sprouts] }));
    const router = await openAt(old);
    expect(router.state.location.search).toBe(now);
  });

  it("says so when the unit of a link is gone", async () => {
    await openAt("/units?open=Croissant");
    expect(inspector().getByText("This unit is not in the current game data.")).toBeInTheDocument();
  });

  it("tries again after a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementationOnce(() => new Response(null, { status: 503 }));
    await openAt("/units");
    expect(screen.getByRole("alert")).toHaveTextContent("The units could not be loaded.");
    await click(button("Try again"));
    expect(shownUnits()).toHaveLength(9);
  });

  it("asks for a preview when somebody rests on a link", async () => {
    await openAt("/units?open=Bun");
    answers.mockImplementation(() =>
      Response.json({ ref: bakers, effects: [{ text: [{ text: "Up before the birds" }] }] }),
    );
    await act(async () => userEvent.hover(inspector().getByRole("link", { name: "Bakers" })));
    expect(await screen.findByText("Up before the birds")).toBeInTheDocument();
    expect(answers).toHaveBeenLastCalledWith("/api/game/things/Bakers/preview");
  });
});
