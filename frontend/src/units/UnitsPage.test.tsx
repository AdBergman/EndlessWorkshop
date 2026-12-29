import { act, cleanup, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import PageSeo from "@/components/Seo/PageSeo";
import { publicRouteSeo } from "@/components/Seo/routeSeo";
import { statusWords } from "@/game/answers/statusWords";
import { units as backendAnswer } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import { MyGameContext, useKeptGame } from "@/game/myGame";
import type { Kind, Ref } from "@/game/types";
import type { Fight, Unit, UnitsAnswer } from "@/game/unitTypes";
import { forgetSteps } from "@/parts/useListPlace";
import UnitsPage from "./UnitsPage";

const ref = (kind: Kind, name: string, key = name): Ref => ({ kind, key, name });

const growers = ref("majorFaction", "Growers", "Faction_Necrophage");
const pruners = ref("majorFaction", "Pruners", "Faction_AlternateNecrophage");

/** The one ability of the invented answer that several units have belongs to their class. */
const spores = ref("ability", "Spores");

function grown(name: string, faction: Ref, from?: string): Unit {
  const [any] = backendAnswer.units;
  return { ...any, ref: ref("unit", name), faction, abilities: [spores], tier: from ? 1 : 0, evolvesFrom: from ? ref("unit", from) : undefined };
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
  abilities: [...backendAnswer.abilities, { ref: spores, effects: [{ text: [{ text: "Spreads" }] }] }],
};

const answers = vi.fn<(path: string) => Response | Promise<Response>>();

beforeEach(() => {
  forgetAll();
  forgetSteps();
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** As App has it. */
const WithMyGame = () => (
  <MyGameContext value={useKeptGame()}>
    <UnitsPage />
  </MyGameContext>
);

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/units", element: <><PageSeo {...publicRouteSeo.units} /><WithMyGame /></> }], { initialEntries: [address] });
  // As the site itself: it builds everything twice while developing.
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  return router;
}

/** Every window is narrow, and as small as a phone. */
const onPhone = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

const click = (target: Element) => act(async () => userEvent.click(target));
const press = (keys: string) => act(async () => userEvent.keyboard(keys));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => within(screen.getByRole("table", { name: "Units" }));
/** The names of the rows. */
const names = () => [...screen.getByRole("table", { name: "Units" }).querySelectorAll<HTMLElement>("[data-opens]")];
const shownUnits = () => names().map((one) => one.textContent);
/** Names repeat in the details, so those of the rows are asked for. */
const name = (words: string) => names().find((one) => one.textContent === words)!;
const count = () => screen.getByRole("heading", { level: 1 });
/** Prices are kept on one line by spaces that do not break. */
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ");
/** The cells after the name, as a reader sees them. */
const rowOf = (words: string) => within(name(words).closest("tr")!).getAllByRole("cell").map(wordsOf);
/** The first cell: the name, and what stands under it. */
const headOf = (words: string) => wordsOf(name(words).closest("th")!);
/** One line of the facts about the open unit. */
const fact = (title: string) => wordsOf(details().getByText(title, { selector: "dt" }).nextElementSibling!);
/** They are open from the beginning, as for a reader who has left them open. */
const withFilters = () => localStorage.setItem("filtersOpen", "true");
const filters = () => within(screen.getByRole("complementary", { name: "Filters" }));
const choose = (group: string, option: string) => click(within(filters().getByRole("group", { name: group })).getByRole("button", { name: new RegExp(`^${option}`) }));
const details = () => within(screen.getByRole("region", { name: "Unit details" }));
const compared = () => within(screen.getByRole("dialog", { name: "Compare units" }));
/** The line over the table, while units are chosen for it. */
const comparison = () => within(screen.getByRole("region", { name: "Comparison" }));
/** The switch for the level of one of the units that are compared. */
const levelOf = (unit: string, level: number) =>
  within(within(compared().getByRole("group", { name: unit })).getByRole("group", { name: "Veterancy" })).getByRole("button", { name: `${level}` });
/** One of the numbers above the comparison. */
const numberOf = (group: string, number: number) => within(compared().getByRole("group", { name: group })).getByRole("button", { name: `${number}` });

describe("the units page", () => {
  it("filters by faction, words and numbers, and keeps the filters in the address", async () => {
    withFilters();
    const router = await openAt("/units");
    expect(count()).toHaveTextContent("All 10 units");

    await choose("Faction", "Lantern Guild");
    expect(shownUnits()).toEqual(["Spark", "Beacon", "Lighthouse"]);
    expect(count()).toHaveTextContent("3 units of the Lantern Guild");
    // An ability and the technology that opens a unit find it too.
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "ground lens"));
    expect(shownUnits()).toEqual(["Beacon"]);
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&q=ground+lens");

    await click(button("Take all filters off"));
    await act(async () => userEvent.type(screen.getByLabelText("Health at least"), "1"));
    // The health of the lighthouse is not known, so nobody can say that it is enough.
    expect(shownUnits()).toHaveLength(9);
    expect(shownUnits()).not.toContain("Lighthouse");

    await act(async () => userEvent.type(screen.getByLabelText("Health at least"), "000"));
    expect(screen.getByText("Nothing found with these filters.")).toBeInTheDocument();
    await click(button("Without filters"));
    expect(shownUnits()).toHaveLength(10);
  });

  it("has its filters closed at first, and says in the title what is on", async () => {
    const router = await openAt("/units?faction=Faction_Lantern&era=5&health=10");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    await click(button("Remove the filter By Era 5"));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&health=10");
    await click(button("Remove the filter Health ≥ 10"));
    expect(count()).toHaveFocus();
    expect(shownUnits()).toHaveLength(3);

    await click(button("Filters 1"));
    expect(filters().getByRole("button", { name: /^Lantern Guild/ })).toHaveAttribute("aria-pressed", "true");
    expect(button("Filters 1")).toHaveFocus();
    cleanup();
    // The next visit finds them open.
    await openAt("/units");
    expect(filters().getByRole("group", { name: "Class" })).toBeInTheDocument();
  });

  it("closes its filters with Escape, and before them nothing else", async () => {
    withFilters();
    await openAt("/units?open=Unit_Heron");
    act(() => filters().getAllByRole("button", { pressed: false })[0].focus());
    await press("{Escape}");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Filters")).toHaveFocus();
    expect(screen.getByRole("region", { name: "Unit details" })).toBeInTheDocument();
  });

  it("says how many units each choice would leave, and offers none that leaves nothing", async () => {
    withFilters();
    const router = await openAt("/units?faction=Faction_Lantern&era=1");
    const steps = within(filters().getByRole("group", { name: "Step" }));
    expect(steps.getAllByRole("button").map(wordsOf)).toEqual(["Base 1", "Specialization 1 0", "Specialization 2 1"]);
    expect(steps.getByRole("button", { name: /^Specialization 1/ })).toBeDisabled();
    // Of the own filter it says what another choice would leave.
    await choose("Faction", "No faction");
    expect(router.state.location.search).toBe("?faction=none&era=1");
    // Pressed again it goes.
    await choose("Faction", "No faction");
    expect(router.state.location.search).toBe("?era=1");
  });

  it("opens the filters over the page on a phone, and closes them with the number that is found", async () => {
    onPhone();
    withFilters();
    await openAt("/units");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await click(button("Filters"));
    const over = within(screen.getByRole("dialog", { name: "Filters" }));
    await click(over.getByRole("button", { name: /^Reed Folk/ }));
    await click(over.getByRole("button", { name: "Show 1 unit of the Reed Folk" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(shownUnits()).toEqual(["Heron"]);
  });

  it("keeps the words of a search that only the filters hide, and offers no way out where there is none", async () => {
    withFilters();
    const router = await openAt("/units?q=heron&tier=2");
    expect(screen.getByText("Nothing found for “heron” with these filters.")).toBeInTheDocument();
    await click(button("Without filters"));
    expect(router.state.location.search).toBe("?q=heron");
    expect(shownUnits()).toEqual(["Heron"]);

    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "zzz"));
    expect(screen.getByText("Nothing found for “heronzzz”.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Without filters" })).not.toBeInTheDocument();
    await click(button("Clear the search"));
    expect(router.state.location.search).toBe("");
    expect(shownUnits().length).toBeGreaterThan(1);
  });

  it("finds a unit by what it does, shows the sentence, and narrows to what says it", async () => {
    withFilters();
    const router = await openAt("/units?q=range+everybody");
    expect(shownUnits()).toEqual(["Spark"]);
    await act(async () => userEvent.hover(button("Kindle (1)")));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("+1 Range on everybody");

    await act(async () => userEvent.clear(screen.getByLabelText("Search units and abilities")));
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "dark seen"));
    await click(button("Torchbearer (10)"));
    expect(router.state.location.search).toBe("?q=dark+seen&class=Class_Torch");
  });

  it("looks outside the faction and the Era for what is not there, and says so", async () => {
    const router = await openAt("/units?faction=Faction_Reed&era=3&q=kindle,+heron");
    expect(shownUnits()).toEqual(["Spark", "Heron"]);
    expect(screen.getByText("kindle").closest("p")).toHaveTextContent("kindle: not in Reed Folk by Era 3, shown from all units");
    // Now the rows differ in it.
    expect(headOf("Spark")).toBe("SparkLantern Guild");

    // The other filters are strict.
    await act(async () => router.navigate("/units?faction=Faction_Reed&tier=2&q=kindle"));
    expect(shownUnits()).toEqual([]);
  });

  it("says how many more a search finds outside the filters, and shows them", async () => {
    const router = await openAt("/units?faction=Faction_Reed&q=dark+seen");
    expect(shownUnits()).toEqual(["Heron"]);
    await click(button("Show the 9 outside these filters"));
    expect(router.state.location.search).toBe("?q=dark+seen");
    expect(shownUnits()).toHaveLength(10);
    await act(async () => router.navigate(-1));
    expect(shownUnits()).toHaveLength(1);
  });

  it("shows what can be had by an Era, and says how many units have no fixed one", async () => {
    withFilters();
    const router = await openAt("/units");
    await choose("Era", "By Era 1");
    expect(router.state.location.search).toBe("?era=1");
    expect(shownUnits()).toEqual(["Spark", "Lighthouse", "Drifter"]);
    expect(screen.getByText("2 of these have no fixed Era.")).toBeInTheDocument();
    await choose("Era", "By Era 1");
    expect(count()).toHaveTextContent("All 10 units");
  });

  it("says over the prices of which Era they are, as long as the filter decides it", async () => {
    await openAt("/units?era=3");
    expect(table().getByRole("columnheader", { name: /^Price in Era\s3$/ })).toBeInTheDocument();

    await click(button("Remove the filter By Era 3"));
    expect(table().getByRole("columnheader", { name: "Price" })).toBeInTheDocument();
  });

  it("names the signs of a price to the keyboard, and says of which unit it is an upgrade", async () => {
    await openAt("/units?era=3");
    const price = button("Beacon").closest("tr")!.querySelector<HTMLElement>("td [tabindex='0']")!;
    await act(async () => price.focus());
    expect(await screen.findByRole("tooltip")).toHaveTextContent("350 Copper and 5 Lamp Oil to upgrade a Spark");
  });

  it("shows the prices of the chosen Era, and of a path all steps together", async () => {
    const router = await openAt("/units?era=3&open=Unit_Beacon");
    expect(rowOf("Spark")).toContain("170 Labour");
    expect(rowOf("Beacon")).toContain("350 Copper, 5 Lamp Oil");
    expect(fact("Price")).toBe("350 Copper and 5 Lamp Oilto upgrade a Spark");
    expect(fact("All steps")).toBe("170 Labour, 350 Copper and 5 Lamp Oilfrom the Spark on, recruited in Era 3");
    await act(async () => router.navigate("/units?open=Unit_Spark"));
    expect(within(details().getByRole("table", { name: "Price by Era" })).getAllByRole("row").map(wordsOf)).toEqual([
      "Era 1 to 2100 Labour",
      "From Era 3170 Labour",
    ]);
  });

  it("names the faction under the first form of a line, but not when only one is shown", async () => {
    const router = await openAt("/units?faction=major");
    expect([headOf("Spark"), headOf("Beacon")]).toEqual(["SparkLantern Guild", "Beacon"]);
    expect(shownUnits()).toHaveLength(9);
    await act(async () => router.navigate("/units?faction=Faction_Lantern"));
    expect(headOf("Spark")).toBe("Spark");
  });

  it("shows who is good against a class, and says it of the open unit", async () => {
    withFilters();
    const router = await openAt("/units?open=Unit_Spark");
    expect(fact("Good against")).toBe(" Torchbearer and  Heroes9% more Damage to them16% less with an enemy beside it");
    expect(fact("Weak against")).toBe(" Torchbearer9% more Damage from them");
    await choose("Good against", "Heroes");
    expect(router.state.location.search).toBe("?open=Unit_Spark&against=hero");
    expect(button("Remove the filter Good against Heroes")).toBeInTheDocument();
    expect(shownUnits()).toHaveLength(10);
  });

  it("does without what an older answer of the backend does not have", async () => {
    const { criticalDamagePercent: _, ...older } = answer;
    answers.mockImplementation(() => Response.json(older));
    await openAt("/units?open=Unit_Spark");
    expect(rowOf("Spark")).toContain("15%");
  });

  it("sorts in both directions, with unknown values last, and goes back to the upgrade lines", async () => {
    const router = await openAt("/units?faction=Faction_Lantern");
    await click(button(/^Health/));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&sort=-health");
    expect(shownUnits()).toEqual(["Beacon", "Spark", "Lighthouse"]);
    await click(button(/^Health/));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&sort=health");
    await click(button("Unit"));
    expect(shownUnits()).toEqual(["Beacon", "Lighthouse", "Spark"]);
    await click(button("By upgrade line"));
    expect(shownUnits()).toEqual(["Spark", "Beacon", "Lighthouse"]);
    expect(screen.queryByRole("button", { name: "By upgrade line" })).not.toBeInTheDocument();
  });

  it("begins with the least of an upkeep, an Era and a name", async () => {
    const router = await openAt("/units");
    for (const [title, begins] of [["Upkeep", "upkeep"], ["Era", "era"], ["Unit", "name"]]) {
      await click(button(title));
      expect(new URLSearchParams(router.state.location.search).get("sort")).toBe(begins);
    }
  });

  it("opens a unit, follows its evolution, and comes back", async () => {
    const router = await openAt("/units");
    expect(document.title).toBe("Units, stats and upgrades | Endless Legend 2");
    await click(table().getByRole("button", { name: "Spark" }));
    expect(document.title).toMatch(/^Spark · .*Unit \| Endless Legend 2$/);
    expect(router.state.location.search).toBe("?open=Unit_Spark");
    expect(name("Spark")).toHaveAttribute("aria-expanded", "true");
    expect(details().getByText("+1 Range on everybody")).toBeInTheDocument();

    await click(details().getByRole("button", { name: "Beacon" }));
    expect(router.state.location.search).toBe("?open=Unit_Beacon");
    expect(fact("How you get it")).toMatch(/^Upgrade the Spark from Era \d \(technology Ground Lens\)/);
    await act(async () => router.navigate(-1));
    expect(name("Spark")).toHaveAttribute("aria-expanded", "true");
  });

  it("shows a picture of the opened unit where there is one", async () => {
    const archers = ["Unit_KinOfSheredyn_Archer", "Unit_UnitedEmpire_Archer"].map((key) => ({ ...grown("Archer", growers), ref: ref("unit", "Archer", key) }));
    answers.mockImplementation(() => Response.json({ ...answer, units: archers }));
    const picture = () => screen.getByRole("main").querySelector("img[width='300']");
    await openAt("/units?open=Unit_KinOfSheredyn_Archer");
    expect(picture()?.getAttribute("src")).toContain("kin_ranged");
    expect(picture()?.closest("[data-details]")).toBe(screen.getByRole("region", { name: "Unit details" }));

    await click(table().getAllByRole("button", { name: "Archer" })[1]);
    expect(screen.getByRole("region", { name: "Unit details" })).toBeInTheDocument();
    expect(picture()).toBeNull();
  });

  it("shows all units at a level of veterancy, which stands in the address", async () => {
    const router = await openAt("/units?faction=Faction_Lantern&open=Unit_Beacon");
    const ofTable = (level: number) => within(screen.getByRole("group", { name: "Veterancy" })).getByRole("button", { name: `${level}` });
    await click(ofTable(2));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&open=Unit_Beacon&veterancy=2");
    // The levels add up: at level 2 it has 10% and 15% more health than without any.
    expect(rowOf("Beacon").slice(0, 3)).toEqual(["77.5", "15.4–19.6", "14"]);
    expect(rowOf("Lighthouse")).toContain("Fight values not known");
    expect(table().getByRole("columnheader", { name: "Health +25%" })).toBeInTheDocument();
    expect(screen.getByText(/^Veterancy 2 adds 25% Health/)).toHaveTextContent("How the game rounds is not in its files.");
    expect(screen.getByText("It takes 40 Experience for level 1 and 90 more for level 2.")).toBeInTheDocument();
    await click(ofTable(0));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&open=Unit_Beacon");
  });

  it("asks for as much health as a unit has at the chosen level", async () => {
    const router = await openAt("/units?health=70");
    expect(shownUnits()).not.toContain("Beacon");
    await act(async () => router.navigate("/units?health=70&veterancy=2"));
    expect(shownUnits()).toContain("Beacon");
  });

  it("shows every unit with the same ability", async () => {
    const router = await openAt("/units?open=Moss");
    await click(details().getByRole("button", { name: "Show the 5 units with Spores" }));
    expect(router.state.location.search).toBe("?open=Moss&with=Spores");
    expect(shownUnits()).toHaveLength(5);
  });

  it("gives the focus back to the name that opened the details", async () => {
    await openAt("/units");
    await click(button("Heron"));
    await click(details().getByRole("button", { name: "Close details" }));
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    expect(button("Heron")).toHaveFocus();
  });

  it("goes from name to name, opens and closes with the keys alone", async () => {
    await openAt("/units?faction=Faction_Lantern");
    act(() => name("Beacon").focus());
    await press("{ArrowDown}{ArrowUp}{ArrowDown}{Enter}");
    expect(name("Lighthouse")).toHaveFocus();
    expect(name("Lighthouse")).toHaveAttribute("aria-expanded", "true");

    await press("{Enter}");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    await press("{Enter}");
    act(() => button("Close details").focus());
    await press("{Escape}");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    expect(name("Lighthouse")).toHaveFocus();
  });

  it("stays at the first and the last name, and leaves the arrows alone in a field and with a second key", async () => {
    withFilters();
    await openAt("/units?faction=Faction_Lantern");
    act(() => name("Lighthouse").focus());
    await press("{ArrowDown}{Meta>}{ArrowUp}{/Meta}{Shift>}{ArrowUp}{/Shift}");
    expect(name("Lighthouse")).toHaveFocus();
    await press("{ArrowUp}{ArrowUp}{ArrowUp}");
    expect(name("Spark")).toHaveFocus();
    act(() => screen.getByLabelText("Search units and abilities").focus());
    await press("{ArrowDown}");
    expect(screen.getByLabelText("Search units and abilities")).toHaveFocus();
  });

  it("goes on at the row that a link in the details opens", async () => {
    await openAt("/units?open=Unit_Spark");
    act(() => details().getByRole("button", { name: "Beacon" }).focus());
    await press("{Enter}");
    expect(name("Beacon")).toHaveAttribute("aria-expanded", "true");
    expect(name("Beacon")).toHaveFocus();
  });

  it("does not take the keyboard when a row goes away", async () => {
    const router = await openAt("/units");
    act(() => name("Moss").focus());
    await act(async () => router.navigate("/units?faction=Faction_Lantern"));
    expect(document.body).toHaveFocus();
  });

  it("closes the details with Escape, but not while typing", async () => {
    withFilters();
    await openAt("/units?open=Unit_Heron");
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "x{Escape}"));
    expect(screen.getByRole("region", { name: "Unit details" })).toBeInTheDocument();
    await click(document.body);
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
  });

  it("puts a comparison together, and opens it only when asked, so that a third unit can be added first", async () => {
    const router = await openAt("/units?open=Unit_Heron");
    expect(screen.queryByRole("region", { name: "Comparison" })).not.toBeInTheDocument();
    await click(details().getByRole("button", { name: "Compare with another unit" }));
    // The next unit is another row, so the first one makes room for it.
    expect(screen.queryByRole("region", { name: "Unit details" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("To compare: Heron. Open another unit and add it.");
    expect(comparison().queryByRole("button", { name: /^Compare/ })).not.toBeInTheDocument();

    for (const next of ["Beacon", "Moss"]) {
      await click(name(next));
      await click(details().getByRole("button", { name: "Add to comparison" }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
    await click(comparison().getByRole("button", { name: "Compare 3 units" }));
    expect(router.state.location.search).toBe("?compare=Unit_Heron%2CUnit_Beacon%2CMoss&at=3");
  });

  it("finds the enemy's unit by its faction, and who the player is stays as it was", async () => {
    localStorage.setItem("myGame", '{"faction":{"key":"Faction_Lantern","name":"Lantern Guild"}}');
    const router = await openAt("/units?faction=Faction_Lantern&open=Unit_Beacon");
    await click(details().getByRole("button", { name: "Compare with another unit" }));
    await act(async () => userEvent.selectOptions(comparison().getByLabelText("Show the units of"), "Growers"));
    expect(router.state.location.search).toBe("?faction=Faction_Necrophage");
    expect(shownUnits()).toEqual(["Seed", "Fern", "Moss"]);
    // Not even the unit that is chosen already: it stands in the line over the table.
    expect(screen.queryByText("Outside the current filters")).not.toBeInTheDocument();
    expect(comparison().getByRole("button", { name: "Remove Beacon from comparison" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("myGame")!).faction.key).toBe("Faction_Lantern");
  });

  it("compares no more than four units, and says so", async () => {
    localStorage.setItem("units.compared", JSON.stringify(["Unit_Beacon", "Unit_Drifter", "Unit_Heron", 7, "Seed"]));
    await openAt("/units?open=Moss&faction=Faction_Lantern");
    expect(comparison().getByText("4 is the most.")).toBeInTheDocument();
    expect(details().getByRole("button", { name: "The comparison is full" })).toBeDisabled();
    await click(comparison().getByRole("button", { name: "Remove Heron from comparison" }));
    expect(count()).toHaveFocus();
    expect(details().getByRole("button", { name: "Add to comparison" })).toBeEnabled();
    await click(comparison().getByRole("button", { name: "Compare 3 units" }));
    expect(screen.getByRole("dialog", { name: "Compare units" })).toHaveTextContent("Seed");
  });

  it("does not break on what the browser has kept", async () => {
    localStorage.setItem("units.compared", '{"a":1}');
    await openAt("/units");
    expect(shownUnits()).toHaveLength(10);
  });

  it("tells what the class does, once, and a price that is a rule", async () => {
    const [torchbearers] = backendAnswer.classes;
    const lamps = grown("Lamp", growers);
    const rule = { purpose: "recruit", rule: "40 + 10 × Lamp Posts", currency: ref("term", "Labour") } as const;
    answers.mockImplementation(() =>
      Response.json({
        ...answer,
        units: [{ ...lamps, costs: [rule], abilities: [ref("ability", "Shine")] }],
        abilities: [{ ref: ref("ability", "Shine"), effects: torchbearers.effects, ofClass: true }],
      }),
    );
    await openAt("/units?open=Lamp");
    expect(details().getByRole("heading", { name: "Every Torchbearer Unit" })).toBeInTheDocument();
    expect(details().getAllByText("Is seen from afar")).toHaveLength(1);
    expect(wordsOf(details().getByText(/^The game's text also says/))).toBe(
      "The game's text also says “Adds 40% Critical Chance”, but its data has no such effect.",
    );
    expect(details().queryByRole("heading", { name: "Shine" })).not.toBeInTheDocument();
    expect(fact("Price")).toBe("(40 + 10 × Lamp Posts) Labour");
  });

  it("names the usual way to get a unit first", async () => {
    await openAt("/units?open=Unit_Drifter");
    // It also comes with a quest, but every player can win over the minor faction.
    expect(fact("How you get it")).toMatch(
      /^From the minor faction Marsh Choir\s*or from a trait\s*or one joins you: quest Afraid of the Dark, only for the Reed Folk/,
    );
  });

  it("puts an or between the ways to a unit, and folds the many", async () => {
    const quests = ["Lost", "Found", "Hidden"].map((name) => ({
      way: "quest" as const,
      from: ref("quest", name),
      sometimes: false,
      onlyFor: [],
    }));
    const units = [{ ...answer.units[0], ref: ref("unit", "Lamp"), sources: [...answer.units[2].sources, ...quests] }];
    answers.mockImplementation(() => Response.json({ ...answer, units }));
    await openAt("/units?open=Lamp");
    const ways = details().getByText("How you get it").parentElement!;
    expect(within(ways).getAllByRole("listitem", { hidden: true }).map(wordsOf)).toEqual([
      expect.stringMatching(/^Recruit it from Era 3 \(Era effect The Herons Return/),
      "or one joins you: quest Lost ",
      "or one joins you: quest Found ",
      "or one joins you: quest Hidden ",
    ]);
    expect(within(ways).getByText("or 1 more way")).toBeInTheDocument();
  });

  it("says what is not known, and never 0", async () => {
    await openAt("/units?open=Unit_Lighthouse");
    // In the table once for the four values that stand together. That no Era is fixed is something else.
    expect(rowOf("Lighthouse").slice(0, 5)).toEqual(["Fight values not known", "6", "?", "9", "not fixed"]);
    expect(screen.getByText("? is not known: the game's files do not say it.")).toBeInTheDocument();
    // On a phone the details have the numbers: health, damage, defense, move and critical chance.
    expect(details().getAllByText("Not known")).toHaveLength(5);
    // And something else again: the chance of the drifter is known, and it is 0.
    expect(rowOf("Drifter").slice(0, 4)).toEqual(["17", "1–23", "1", "0"]);
  });

  it("compares with the first unit, or with the one that is chosen", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon,Unit_Lighthouse");
    const health = () => within(screen.getByRole("row", { name: /^Health/ })).getAllByRole("cell").map(wordsOf);
    expect(health()).toEqual(["31", "62 better +31", "Not known"]);

    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Beacon" }));
    expect(health()).toEqual(["62 better ", "31−31", "Not known"]);

    await click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("puts the numbers between two units, and says which is better: more health, but less upkeep", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Heron");
    const row = (title: string) =>
      Array.from(compared().getByRole("rowheader", { name: title }).closest("tr")!.children, (cell) => wordsOf(cell as HTMLElement).trim());
    expect(row("Health")).toEqual(["31", "Health", "44 better +13"]);
    expect(row("Upkeep")).toEqual(["1 better −2", "Upkeep", "3"]);
  });

  it("puts another form of the same line in the place of a unit", async () => {
    const router = await openAt("/units?compare=Unit_Heron,Unit_Spark");
    await click(within(compared().getByRole("list", { name: "Forms of the Spark" })).getByRole("button", { name: "Beacon" }));
    expect(new URLSearchParams(router.state.location.search).get("compare")).toBe("Unit_Heron,Unit_Beacon");
  });

  it("shows what only one of them does, and once what both do", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon");
    const part = (title: string) => wordsOf(compared().getByRole("heading", { name: title }).closest("section")!);
    // The class says what its abilities only repeat.
    expect(part("Abilities")).toContain("Both: Torchbearer");
    expect(part("Only the Spark")).toBe("Only the SparkKindle+1 Range on everybodySudden Flash");
    expect(part("Only the Beacon")).toBe("Only the BeaconNone");
  });

  it("says under the table how a fight works, with the numbers of the game", async () => {
    await openAt("/units");
    const how = button("How a fight works");
    expect(how).toHaveAttribute("aria-expanded", "false");

    await click(how);
    const part = (title: string) => wordsOf(screen.getByRole("heading", { name: title }).closest("section")!);
    expect(part("One hit")).toContain("What is left when Defense is as high as the Damage: Not known.");
    expect(part("One hit")).toContain("How the game rounds them: Not known.");
    expect(part("One hit")).toContain("Percents on Damage are added up: +9% and +12% are +21%.");
    expect(screen.getByText(/^Send/)).toHaveTextContent(
      "Send Torchbearer at Torchbearer Units and stand beside them: +9% Damage for you, −25% for them.",
    );
    expect(part("Striking back")).toBe(
      "Striking backUnless an ability says otherwise, a Unit attacked from the next tile strikes back 2 times in a Battle Round, with 60% of its Damage," +
        " and nobody strikes back at a shot from afar, or at Torchbearer after 4 tiles of movement." +
        "Step out of the tiles around a close-combat enemy, and it hits you for free, but not Torchbearer.",
    );
    expect(part("Class against class, +9% Damage")).toContain("Against Torchbearer: TorchbearerAgainst Heroes: Torchbearer");
    expect(part("Where a Unit stands")).toContain("4 enemies beside it: −20% Defense, and the same again for each further one");
    expect(part("Where a Unit stands")).toContain("Wounded: −20% Damage at 40% of its Health, down to −40%");
    expect(part("Before the fight")).toContain("the game itself calls it Cosy Evening or Long Night.");
    expect(part("Before the fight")).toContain("begins the battle, and each of its Units has 50 Shield.");
    expect(part("How it ends")).toContain(
      "the Units of the loser also lose 35% of their highest Health. With a minor faction in the fight the data says 90%. Whose Units: Not known.",
    );
    expect(part("How it ends")).toContain("At most seven Battle Rounds, says the game's text");
    expect(part("Against the computer")).toContain("As an Owl+5% Health and +4% Damage+6.5% Health and +2% Damage");
    expect(part("Against the computer")).toContain("On Dozing your Units are the stronger ones.");
  });

  it("says against whom no class has a bonus, and does not offer that as a filter", async () => {
    withFilters();
    const moth = ref("unitClass", "Moth");
    const { fight, units } = answer;
    const classBonuses = [{ percent: 9, by: [moth], against: [units[0].unitClass] }];
    const gearBonuses = [
      { percent: 30, item: ref("equipment", "Net"), heroClass: "Archer", against: [moth, ref("unitClass", "Great Moth")] },
      { percent: 20, item: ref("equipment", "Nan's Candle"), against: [moth] },
    ];
    const moths = ["Moth", "Great Moth"].map((name) => ({ ...units[0], ref: ref("unit", name), unitClass: ref("unitClass", name) }));
    answers.mockImplementation(() => Response.json({ ...answer, units: [...units, ...moths], fight: { ...fight, classBonuses, gearBonuses } }));
    await openAt("/units");
    const choices = screen.getByRole("group", { name: "Good against" });
    expect(choices).toHaveTextContent("No class has a bonus against Great Moth or Moth.");
    expect(within(choices).getAllByRole("button").map(wordsOf)).toEqual(["Torchbearer 1", "Heroes 0"]);

    await click(button("How a fight works"));
    expect(screen.getAllByText(/^No class has a bonus against Moth/)).toHaveLength(1);
    expect(wordsOf(screen.getByText(/^No class has a bonus against Moth\. Keep/))).toBe(
      "No class has a bonus against Moth. Keep Torchbearer away from it: Moth does 9% more Damage to Torchbearer." +
        " An Archer Hero with the Net does 30% more Damage to Moth. A Hero with Nan's Candle does 20% more Damage to Moth.",
    );
  });

  it("opens the text about a fight for whoever is sent there, and leads from it to who is good against a class", async () => {
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this);
    };
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    const router = await openAt("/units?open=Unit_Spark");
    await click(details().getByRole("link", { name: "How a fight works" }));
    expect(button("How a fight works")).toHaveAttribute("aria-expanded", "true");
    expect(button("How a fight works")).toHaveFocus();
    expect(scrolled.at(-1)).toContainElement(button("How a fight works"));
    await click(button("Against Torchbearer"));
    expect(router.state.location.search).toBe("?open=Unit_Spark&against=Class_Torch");
    expect(button("How a fight works")).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves out what is not known of a fight, and asks nobody to believe a number", async () => {
    const fight: Fight = {
      strikingBack: null,
      charge: null,
      slippingAway: [],
      classBonuses: [],
      gearBonuses: [],
      higherDamage: null,
      securedDefense: null,
      forestDefense: null,
      riverDefense: null,
      surrounded: null,
      besideEnemy: null,
      defendingDefense: null,
      wounded: null,
      guardShield: null,
      retreatHealth: null,
      commandPostHealth: null,
      minorFactionHealth: null,
      mostRounds: null,
      outlooks: [],
      computer: [],
    };
    answers.mockImplementation(() => Response.json({ ...answer, fight }));
    await openAt("/units");
    await click(button("How a fight works"));
    expect(screen.getByText(/strikes back/)).toHaveTextContent(
      "strikes back, and nobody strikes back at a shot from afar. How often, and with how much of its Damage: Not known.",
    );
    expect(screen.queryByText(/null|undefined|NaN|In a forest|added up:|Send|Higher than|Against the computer|Class against/)).not.toBeInTheDocument();
  });

  it("says what a critical hit does, and what all steps are, where they are compared", async () => {
    const [spark, ...others] = answer.units.filter((unit) => unit.combat);
    const sharp = { ...spark, combat: { ...spark.combat!, damageMax: 60, criticalChance: 0.1 } };
    answers.mockImplementation(() => Response.json({ ...answer, criticalDamagePercent: 150, units: [sharp, ...others] }));
    await openAt(`/units?compare=${sharp.ref.key},${others[0].ref.key}`);
    const row = within(compared().getByRole("row", { name: /Critical/ }));
    expect(wordsOf(row.getAllByRole("cell")[0])).toMatch(/^10%.* ?90 Damage$/);
    expect(compared().getByText("All steps: recruiting it and each upgrade up to this one.")).toBeInTheDocument();
  });

  it("says in the comparison how a fight works, under the numbers", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon");
    await click(compared().getByRole("button", { name: "How a fight works" }));
    expect(compared().getByRole("heading", { name: "Striking back" })).toBeInTheDocument();
    expect(compared().getByText("Class, terrain and retaliation are not included.")).toBeInTheDocument();
  });

  it("says behind the name of a status what it does, once in a panel and for each unit that is compared, but not in a row", async () => {
    const dazzled = ref("status", "Dazzled", "Status_Dazzled");
    const shaded = ref("status", "Shaded");
    const dazzles = { text: [{ text: "Makes " }, { text: "Dazzled", link: dazzled }, { text: ", then " }, { text: "Shaded", link: shaded }] };
    const [blink, wink] = ["Blink", "Wink"].map((name) => ({ ref: ref("ability", name), effects: [dazzles, structuredClone(dazzles)] }));
    const lamps = ["Lamp", "Torch"].map((name, index) => ({ ...grown(name, growers), abilities: [[blink, wink][index].ref] }));
    const [lamp] = lamps;
    lamp.abilities = [blink.ref, wink.ref];
    answers.mockImplementation((path) =>
      Response.json(path.endsWith("/statuses") ? statusWords : { ...answer, units: lamps, abilities: [blink, wink] }),
    );
    await openAt("/units?open=Lamp");
    expect(details().getAllByText(/^Makes/).map(wordsOf)[0]).toBe("Makes Dazzled (+30% Critical, −20% Flames), then Shaded");
    expect(details().getAllByText(/\(\+30% Critical/)).toHaveLength(1);
    expect(rowOf("Lamp").join()).not.toContain("(");

    await click(details().getByRole("button", { name: "Compare with another unit" }));
    await click(name("Torch"));
    await click(button("Add to comparison"));
    await click(button("Compare 2 units"));
    expect(compared().queryByText(/\(\+30% Critical/)).toBeInTheDocument();
  });

  it("does not say that only one unit has what two of three have", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon,Unit_Heron");
    expect(compared().getByRole("heading", { name: "Abilities" })).toBeInTheDocument();
    expect(compared().queryByRole("heading", { name: /^Only/ })).not.toBeInTheDocument();
  });

  it("compares prices at one Era, which stands in the address", async () => {
    // The beacon comes in Era 3, when its base form costs more than at the start.
    const units = answer.units.map((unit) => (unit.ref.key === "Unit_Beacon" ? { ...unit, era: 3 } : unit));
    answers.mockImplementation(() => Response.json({ ...answer, units }));
    const router = await openAt("/units?compare=Unit_Heron,Unit_Beacon");
    const prices = (title: string) => within(compared().getByRole("row", { name: new RegExp(`${title}`) })).getAllByRole("cell").map(wordsOf);
    // Without an Era in the address it is the first in which both can be had.
    expect(numberOf("Prices in Era", 3)).toHaveAttribute("aria-pressed", "true");
    // 150 Labour are neither more nor less than 350 Copper.
    expect(prices("Price")).toEqual(["150 Labour", "350 Copper, 5 Lamp Oil"]);
    expect(prices("All steps")).toEqual(["150 Labour better ", "170 Labour, 350 Copper, 5 Lamp Oil"]);

    await click(numberOf("Prices in Era", 1));
    expect(router.state.location.search).toBe("?compare=Unit_Heron%2CUnit_Beacon&at=1");
    expect(prices("Price")).toEqual(["150 Labourfrom Era 3", "350 Copper, 5 Lamp Oilfrom Era 3"]);

    await click(compared().getByRole("button", { name: "Close" }));
    expect(router.state.location.search).toBe("");
  });

  it("compares units at the level that the table has, until one has a level of its own", async () => {
    const router = await openAt("/units?veterancy=2&compare=Unit_Spark,Unit_Beacon,Unit_Lighthouse&at=1");
    const values = (title: string) => within(compared().getByRole("row", { name: new RegExp(`^${title}`) })).getAllByRole("cell").map(wordsOf);
    expect(values("Health")).toEqual(["38.75", "77.5 better +38.75", "Not known"]);
    expect(compared().getByText(/How the game rounds is not in its files/)).toBeInTheDocument();
    await click(levelOf("Spark", 0));
    expect(values("Health")).toEqual(["31", "77.5 better +46.5", "Not known"]);
    const levels = () => new URLSearchParams(router.state.location.search).get("levels");
    expect(levels()).toBe("0,2,2");
    // It goes with the unit, whatever place that one has.
    await click(compared().getByRole("button", { name: "Beacon" }));
    expect(levels()).toBe("2,0,2");
    expect(values("Health")).toEqual(["77.5 better ", "31−46.5", "Not known"]);
    // The table keeps its own.
    await click(compared().getByRole("button", { name: "Close" }));
    expect(router.state.location.search).toBe("?veterancy=2");
  });

  it("has no switch for the level when nothing is known of it, and none that an address has made up", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon&veterancy=7&levels=9,,x");
    expect(levelOf("Spark", 0)).toHaveAttribute("aria-pressed", "true");
    cleanup();
    forgetAll();
    answers.mockImplementation(() => Response.json({ ...answer, veterancy: null }));
    await openAt("/units?compare=Unit_Spark,Unit_Beacon&veterancy=2");
    expect(compared().queryByRole("group", { name: "Veterancy" })).not.toBeInTheDocument();
    expect(compared().getByRole("rowheader", { name: "Health" }).closest("tr")).toHaveTextContent("31 Health62 better +31");
  });

  it.each([
    ["the filter", "/units?era=5", 5],
    ["my game", "/units", 4],
  ])("compares at the Era of %s", async (_, address, era) => {
    localStorage.setItem("units.compared", '["Unit_Spark","Unit_Beacon"]');
    localStorage.setItem("myGame", '{"era":4}');
    const router = await openAt(address);
    await click(button("Compare 2 units"));
    expect(new URLSearchParams(router.state.location.search).get("at")).toBe(`${era}`);
  });

  it("draws the upgrade lines, and says under them what is grey", async () => {
    const router = await openAt("/units?faction=Faction_Lantern");
    const strokes = () => names().map((one) => one.closest("th")!.querySelectorAll("i[class*='stroke']").length);
    expect(strokes()).toEqual([0, 1, 1]);
    expect(screen.getByText("A grey number is the same as one step before.")).toBeInTheDocument();
    // The form in the middle is gone, and nobody can say from the strokes what comes from what.
    await act(async () => router.navigate("/units?faction=Faction_Lantern&era=1"));
    expect(shownUnits()).toEqual(["Spark", "Lighthouse"]);
    expect(strokes()).toEqual([0, 0]);
    expect(screen.queryByText("A grey number is the same as one step before.")).not.toBeInTheDocument();
  });

  it("copies the table with the keys of the game, and shows them", async () => {
    await openAt("/units?faction=Faction_Lantern&veterancy=1");
    const copied = vi.fn(async (_: ClipboardItem[]) => undefined);
    vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write: copied, writeText: vi.fn() } });
    await click(button("Copy the table"));
    expect(await screen.findByText(/copied/)).toBeInTheDocument();

    expect(screen.queryByText("Unit_Beacon")).not.toBeInTheDocument();
    await click(screen.getByRole("switch", { name: "Show keys" }));
    expect(rowOf("Beacon")[0]).toContain("Unit_Beacon");
  });

  it("has a filter for the step that an address asks for", async () => {
    await openAt("/units?tier=2");
    expect(button("Remove the filter Specialization 2")).toBeInTheDocument();
    expect(shownUnits()).toEqual(["Lighthouse"]);
  });

  it.each([
    ["/units?faction=lantern&unitKey=Unit_Beacon", "?open=Unit_Beacon"],
    ["/units?unit=light-house&minor=1", "?open=Unit_Lighthouse"],
    ["/units?unit=sprout&origin=pruner", "?open=Sprout_2"],
    ["/units?unit=sprout", "?q=sprout"],
    ["/units?faction=reed", "?faction=Faction_Reed"],
    ["/units?faction=alternatenecrophage", "?faction=Faction_AlternateNecrophage"],
    ["/units?faction=faction_alternatenecrophage&tier=1", "?faction=Faction_AlternateNecrophage&tier=1"],
    ["/units?faction=Faction_Reed&tier=0", "?faction=Faction_Reed&tier=0"],
    ["/units?faction=millers", ""],
    ["/units?era=7&faction=reed", "?faction=Faction_Reed"],
    ["/units?era=02", ""],
    // It had four views, which are one table now.
    ["/units?view=recruitment&with=Tech_Lens&sort=price", "?with=Tech_Lens&sort=price"],
    ["/units?view=paths&faction=Faction_Reed&sort=-health", "?faction=Faction_Reed"],
  ])("still understands the old address %s", async (old, now) => {
    const sprouts = [grown("Sprout", growers), { ...grown("Sprout", pruners), ref: ref("unit", "Sprout", "Sprout_2") }];
    answers.mockImplementation(() => Response.json({ ...answer, units: [...answer.units, ...sprouts] }));
    const router = await openAt(old);
    expect(router.state.location.search).toBe(now);
  });

  it("closes long details at their end too, on a phone", async () => {
    onPhone();
    const contentRect = { height: 5000 };
    vi.stubGlobal("ResizeObserver", class {
      constructor(private tell: (seen: object[]) => void) {}
      observe() { this.tell([{ contentRect }]); }
      disconnect() {}
    });
    await openAt("/units?open=Unit_Lighthouse");
    await click(button("Close"));
    expect(screen.queryByRole("region", { name: "Unit details" })).not.toBeInTheDocument();
    expect(button("Lighthouse")).toHaveFocus();
  });

  it("says that the unit of a link is gone, and the keys lead from there to the table", async () => {
    answers.mockImplementation((path) => (path.startsWith("/api/game/things/") ? new Response("", { status: 404 }) : Response.json(answer)));
    await openAt("/units?open=Unit_Candle");
    expect(details().getByText("Entry not found. Check the address, or search.")).toBeInTheDocument();
    await press("{Escape}");
    expect(names()[0]).toHaveFocus();
  });

  it("can be used while the units are on the way", async () => {
    withFilters();
    let arrive = (_: Response) => {};
    answers.mockImplementation(() => new Promise((resolve) => (arrive = resolve)));
    await openAt("/units");
    expect(screen.getByText("Loading units")).toBeInTheDocument();
    expect(screen.queryByText(/\d units/)).not.toBeInTheDocument();
    // Nobody knows yet how many there are: not "0", and not off.
    expect(button("By Era 1")).toBeEnabled();

    const search = screen.getByLabelText("Search units and abilities");
    await act(async () => userEvent.type(search, "kindle"));
    await act(async () => arrive(Response.json(answer)));
    expect(search).toBeInTheDocument();
    expect(search).toHaveFocus();
    expect(search).toHaveValue("kindle");
    expect(shownUnits()).toEqual(["Spark"]);
    expect(count()).toHaveTextContent("1 unit");
  });

  it("brings the row of a link into view when the units come, and never again", async () => {
    withFilters();
    const scrolled: string[] = [];
    // jsdom has no layout, so it cannot scroll.
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.querySelector("[data-opens]")?.textContent ?? "");
    };
    // Every row is below the window.
    vi.stubGlobal("innerHeight", -1);
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    let arrive = (_: Response) => {};
    answers.mockImplementation(() => new Promise((resolve) => (arrive = resolve)));
    await openAt("/units?open=Unit_Lighthouse");
    expect(scrolled).toEqual([]);
    await act(async () => arrive(Response.json(answer)));
    expect(scrolled).toEqual(["Lighthouse"]);

    // The rows go and come back, and another one is opened: the table stays where the reader has it.
    const search = screen.getByLabelText("Search units and abilities");
    await act(async () => userEvent.type(search, "zzz"));
    expect(shownUnits()).toEqual([]);
    await act(async () => userEvent.clear(search));
    await click(button("Heron"));
    expect(scrolled).toHaveLength(1);
  });

  it("tries again after a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementationOnce(() => new Response(null, { status: 503 }));
    await openAt("/units");
    expect(screen.getByRole("alert")).toHaveTextContent("The units could not be loaded.");
    await click(button("Try again"));
    expect(shownUnits()).toHaveLength(10);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("asks for a preview when somebody rests on a link", async () => {
    await openAt("/units?open=Unit_Heron");
    answers.mockImplementation(() =>
      Response.json({ ref: ref("majorFaction", "Reed Folk"), effects: [{ text: [{ text: "Up before the birds" }] }] }),
    );
    await act(async () => userEvent.hover(details().getByRole("link", { name: "Reed Folk" })));
    expect(await screen.findByText("Up before the birds")).toBeInTheDocument();
    expect(answers).toHaveBeenLastCalledWith("/api/game/things/Faction_Reed/preview");
  });
});
