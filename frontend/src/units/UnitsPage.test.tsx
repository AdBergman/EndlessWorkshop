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
import { forgetPlaces } from "@/parts/useListPlace";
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
  forgetPlaces();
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
/** Names repeat in the panel, so those of the table or the tree are asked for. */
const name = (words: string) => screen.getAllByRole("button", { name: words }).find((one) => one.closest("table") && !one.closest("aside"))!;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => within(screen.getByRole("table", { name: "Units" }));
const headings = () => table().getAllByRole("columnheader").map((heading) => heading.textContent?.replace(/ [↑↓]$/, ""));
/** Prices are kept on one line by spaces that do not break. */
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ");
/** The cells after the name, as a reader sees them. */
const rowOf = (name: string) => {
  const row = table().getAllByRole("row").find((one) => within(one).queryByRole("button", { name }));
  return within(row!).getAllByRole("cell").map(wordsOf);
};
const inspector = () => within(screen.getByRole("complementary", { name: "Unit inspector" }));
const compared = () => within(screen.getByRole("dialog", { name: "Compare units" }));
/** One of the numbers above the comparison. */
const numberOf = (group: string, number: number) => within(compared().getByRole("group", { name: group })).getByRole("button", { name: `${number}` });
const shownUnits = () =>
  table()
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
    await click(button("More +"));
    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "1"));
    // The health of the lighthouse is not known, so nobody can say that it is enough.
    expect(shownUnits()).toHaveLength(9);
    expect(shownUnits()).not.toContain("Compare Lighthouse Lantern Guild");

    await act(async () => userEvent.type(screen.getByLabelText(/Health/), "000"));
    expect(screen.getByText("No unit with these filters.")).toBeInTheDocument();
    await click(button("Without filters"));
    expect(shownUnits()).toHaveLength(10);
  });

  it("keeps the words of a search that only the filters hide, and offers no way out where there is none", async () => {
    const router = await openAt("/units?q=heron&tier=2");
    expect(screen.getByText('No unit matches "heron" with these filters.')).toBeInTheDocument();
    await click(button("Without filters"));
    expect(router.state.location.search).toBe("?q=heron");
    expect(shownUnits()).toEqual(["Compare Heron Reed Folk"]);

    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "zzz"));
    expect(screen.getByText('No unit matches "heronzzz".')).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Without filters" })).not.toBeInTheDocument();
  });

  it("finds a unit by what it does, shows the sentence, and narrows to what says it", async () => {
    const router = await openAt("/units?q=range+everybody");
    expect(shownUnits()).toEqual(["Compare Spark Lantern Guild"]);
    await act(async () => userEvent.hover(button("Kindle (1)")));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("+1 Range on everybody");

    await act(async () => userEvent.clear(screen.getByLabelText("Search units and abilities")));
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "dark seen"));
    await click(button("Torchbearer (10)"));
    expect(router.state.location.search).toBe("?q=dark+seen&class=Class_Torch");
  });

  it("looks outside the faction and the Era for what is not there, and says so", async () => {
    const router = await openAt("/units?faction=Faction_Reed&era=3&q=kindle,+heron");
    expect(shownUnits()).toEqual(["Compare Heron Reed Folk", "Compare Spark Lantern Guild"]);
    expect(screen.getByRole("status")).toHaveTextContent("kindle: not in Reed Folk by Era 3, shown from all units");
    // Now the rows differ in it.
    expect(headings()).toContain("Faction");

    // The other filters are strict.
    await act(async () => router.navigate("/units?faction=Faction_Reed&tier=2&q=kindle"));
    expect(shownUnits()).toEqual([]);
  });

  it("says how many more a search finds outside the filters, and shows them", async () => {
    const router = await openAt("/units?faction=Faction_Reed&q=dark+seen");
    expect(shownUnits()).toEqual(["Compare Heron Reed Folk"]);
    await click(button("Show the 9 outside these filters"));
    expect(router.state.location.search).toBe("?q=dark+seen");
    expect(shownUnits()).toHaveLength(10);
    await act(async () => router.navigate(-1));
    expect(shownUnits()).toHaveLength(1);
  });

  it("shows what can be had by an Era, and says how many units have no fixed one", async () => {
    const router = await openAt("/units");
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Era"), "By Era 1"));
    expect(router.state.location.search).toBe("?era=1");
    expect(shownUnits().map((name) => name?.split(" ")[1])).toEqual(["Drifter", "Lighthouse", "Spark"]);
    expect(screen.getByText("3 of 10 units, 2 with no fixed Era")).toBeInTheDocument();

    await act(async () => userEvent.selectOptions(screen.getByLabelText("Era"), "All Eras"));
    expect(screen.getByText("10 units")).toBeInTheDocument();
  });

  it("shows the prices of the chosen Era, and of a path all steps together", async () => {
    await openAt("/units?view=recruitment&era=3&open=Unit_Beacon");
    expect(rowOf("Spark")).toContain("170 Labour to recruit");
    expect(rowOf("Beacon")).toContain("350 Copper · 5 Lamp Oil to specialize");
    const path = within(inspector().getByRole("table", { name: "Path and price" }));
    expect(path.getAllByRole("row").map(wordsOf)).toEqual([
      "SparkStart170 Labour",
      "BeaconEra 2350 Copper · 5 Lamp Oil",
    ]);
    const whole = inspector().getByText("Whole path").parentElement!;
    expect(wordsOf(whole)).toBe("Whole path 170 Labour · 350 Copper · 5 Lamp Oil");
  });

  it("puts what the reader came for first: the fight, or how to get the unit", async () => {
    const sections = () => inspector().getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    await openAt("/units?open=Unit_Spark");
    expect(sections()).toEqual(["Abilities", "Every Torchbearer unit", "Path and price", "How to get it", "Lore"]);
    await click(screen.getByRole("link", { name: "Recruitment" }));
    expect(sections()).toEqual(["Path and price", "How to get it", "Abilities", "Every Torchbearer unit", "Lore"]);
  });

  it("leaves out the faction when only one is chosen", async () => {
    await openAt("/units?faction=major");
    expect(headings()).toContain("Faction");
    expect(shownUnits()).toHaveLength(9);
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Reed Folk"));
    expect(headings()).not.toContain("Faction");
  });

  it("does without what an older answer of the backend does not have", async () => {
    const { criticalDamagePercent: _, ...older } = answer;
    answers.mockImplementation(() => Response.json(older));
    await openAt("/units?open=Unit_Spark");
    expect(inspector().getByText("15%")).toBeInTheDocument();
  });

  it("sorts in both directions, with unknown values last", async () => {
    const router = await openAt("/units?faction=Faction_Lantern");
    expect(button(/^Health/)).toHaveTextContent("↓");
    await click(button(/^Health/));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&sort=-health");
    expect(shownUnits().map((name) => name?.split(" ")[1])).toEqual(["Beacon", "Spark", "Lighthouse"]);
    await click(button(/^Health/));
    expect(shownUnits().map((name) => name?.split(" ")[1])).toEqual(["Spark", "Beacon", "Lighthouse"]);
  });

  it("begins with the least of a price, an Era and a name", async () => {
    const router = await openAt("/units?view=recruitment");
    const sort = () => new URLSearchParams(router.state.location.search).get("sort");
    for (const [title, begins] of [["Upkeep", "upkeep"], ["Era", "era"], ["Unit", "name"]]) {
      expect(button(title)).toHaveTextContent("↑");
      await click(button(title));
      expect(sort()).toBe(begins);
    }
  });

  it("opens a unit, follows its evolution, and comes back", async () => {
    const router = await openAt("/units");
    expect(document.title).toBe("Units, stats and upgrades | Endless Legend 2");
    await click(table().getByRole("button", { name: "Spark" }));
    expect(document.title).toMatch(/^Spark · .*Unit \| Endless Legend 2$/);
    expect(router.state.location.search).toBe("?open=Unit_Spark");
    expect(inspector().getByRole("heading", { name: "Spark" })).toBeInTheDocument();
    // Its price is the one of Era 1. The later one is in the list of the other Eras.
    expect(inspector().getByRole("row", { name: /^Spark Start 100\sLabour$/ })).toBeInTheDocument();
    expect(inspector().getByText("From Era 3")).toBeInTheDocument();
    expect(inspector().getByText("+1 Range on everybody")).toBeInTheDocument();

    await click(inspector().getByRole("button", { name: "Beacon" }));
    expect(inspector().getByRole("heading", { name: "Beacon" })).toBeInTheDocument();
    expect(inspector().getByText(/lets you specialize into it/)).toBeInTheDocument();
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByRole("heading", { name: "Spark" })).toBeInTheDocument();
  });

  it("shows a picture of the opened unit where there is one, and nothing in its place where there is none", async () => {
    const archers = ["Unit_KinOfSheredyn_Archer", "Unit_UnitedEmpire_Archer"].map((key) => ({ ...grown("Archer", growers), ref: ref("unit", "Archer", key) }));
    answers.mockImplementation(() => Response.json({ ...answer, units: archers }));
    const picture = () => screen.getByRole("main").querySelector("img[width='300']");
    await openAt("/units?open=Unit_KinOfSheredyn_Archer");
    expect(picture()?.getAttribute("src")).toContain("kin_ranged");
    expect(picture()?.closest("aside")).toBe(screen.getByRole("complementary", { name: "Unit inspector" }));

    await click(table().getAllByRole("button", { name: "Archer" })[1]);
    expect(inspector().getByRole("heading", { name: "Archer" })).toBeInTheDocument();
    expect(picture()).toBeNull();
  });

  it("shows what a unit gains with each level of veterancy, and nothing where its fight is not known", async () => {
    const router = await openAt("/units?open=Unit_Beacon");
    const levels = () => inspector().queryByRole("table", { name: "By veterancy level" });
    // The levels add up: at level 2 it has 10% and 15% more health than without any.
    expect(within(levels()!).getAllByRole("row").slice(1).map((row) => [...row.children].map(wordsOf))).toEqual([
      ["1", "68.2", "13.2–16.8", "10", "+40"],
      ["2", "77.5", "15.4–19.6", "14", "+90"],
    ]);
    await act(async () => router.navigate("/units?open=Unit_Lighthouse"));
    expect(levels()).not.toBeInTheDocument();
  });

  it("shows every unit with the same ability", async () => {
    const router = await openAt("/units?open=Moss");
    await click(inspector().getByRole("button", { name: "Show the 5 units with Spores" }));
    expect(router.state.location.search).toBe("?open=Moss&with=Spores&view=abilities");
    expect(shownUnits()).toHaveLength(5);
  });

  it("gives the focus back to the name that opened the panel", async () => {
    await openAt("/units");
    await click(button("Heron"));
    await click(inspector().getByRole("button", { name: "Close inspector" }));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Heron")).toHaveFocus();
  });

  it("goes from name to name, into the panel and back with the keys alone", async () => {
    await openAt("/units?faction=Faction_Lantern");
    act(() => name("Beacon").focus());
    await press("{ArrowDown}{ArrowDown}{ArrowUp}{Enter}");
    expect(inspector().getByRole("heading", { level: 2 })).toHaveTextContent("Lighthouse");
    expect(name("Lighthouse")).toHaveFocus();
    expect(screen.getByText("Lighthouse is open. Enter again goes to the details.")).toBeInTheDocument();

    await press("{Enter}");
    expect(inspector().getByRole("heading", { level: 2 })).toHaveFocus();
    expect(screen.queryByText(/Enter again goes to/)).not.toBeInTheDocument();
    await press("{Escape}");
    expect(name("Lighthouse")).toHaveFocus();
    expect(screen.getByRole("complementary")).toBeInTheDocument();
    await press("{Escape}");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(name("Lighthouse")).toHaveFocus();
  });

  it("stays at the first and the last name, and leaves the arrows alone in a field and with a second key", async () => {
    await openAt("/units?faction=Faction_Lantern");
    act(() => name("Spark").focus());
    await press("{ArrowDown}{Meta>}{ArrowUp}{/Meta}{Shift>}{ArrowUp}{/Shift}");
    expect(name("Spark")).toHaveFocus();
    await press("{ArrowUp}{ArrowUp}{ArrowUp}");
    expect(name("Beacon")).toHaveFocus();
    act(() => screen.getByLabelText("Search units and abilities").focus());
    await press("{ArrowDown}");
    expect(screen.getByLabelText("Search units and abilities")).toHaveFocus();
  });

  it("keeps the row in its place while the panel makes the table narrow, and wide again", async () => {
    // jsdom draws nothing: a row is 40 pixels high, and 60 beside the panel.
    const isNarrow = () => screen.queryByRole("complementary") !== null;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => (isNarrow() ? 900 : 1300));
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
    vi.spyOn(HTMLTableRowElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLTableRowElement) {
      const height = isNarrow() ? 60 : 40;
      return { top: this.rowIndex * height - (this.closest("div")?.scrollTop ?? 0), height } as DOMRect;
    });
    await openAt("/units");
    await click(button("Close inspector"));
    const box = name("Moss").closest("tr")!.closest("div")!;
    box.scrollTop = 100;
    const place = () => name("Moss").closest("tr")!.getBoundingClientRect().top;
    const before = place();
    await click(name("Moss"));
    expect(isNarrow()).toBe(true);
    expect([place(), box.scrollTop]).toEqual([before, 100 + name("Moss").closest("tr")!.rowIndex * 20]);
    await press("{Escape}");
    expect(isNarrow()).toBe(false);
    expect([place(), box.scrollTop]).toEqual([before, 100]);
  });

  it("goes back one step only, however often the same name was pressed", async () => {
    const router = await openAt("/units");
    await click(name("Heron"));
    await click(name("Heron"));
    await press("{Enter}");
    await act(async () => router.navigate(-1));
    expect(router.state.location.search).toBe("");
  });

  it("goes on at the new name after a link in the panel and after Back, and from there to its row", async () => {
    await openAt("/units?open=Unit_Spark");
    act(() => inspector().getByRole("button", { name: "Beacon" }).focus());
    await press("{Enter}");
    expect(inspector().getByRole("heading", { name: "Beacon" })).toHaveFocus();
    act(() => inspector().getByRole("button", { name: "← Back" }).focus());
    await press("{Enter}");
    expect(inspector().getByRole("heading", { name: "Spark" })).toHaveFocus();
    await press("{Escape}");
    expect(name("Spark")).toHaveFocus();
  });

  it("does not take the keyboard when a row goes away", async () => {
    const router = await openAt("/units");
    act(() => name("Moss").focus());
    await act(async () => router.navigate("/units?faction=Faction_Lantern"));
    expect(inspector().getByRole("heading", { level: 2 })).toHaveTextContent("Beacon");
    expect(document.body).toHaveFocus();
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
    onPhone();
    const router = await openAt("/units");
    await click(button("Heron"));
    const panel = within(screen.getByRole("dialog", { name: "Unit inspector" }));
    expect(panel.getByRole("heading", { name: "Heron" })).toHaveFocus();
    await click(panel.getByRole("button", { name: "Close inspector" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("");
    expect(button("Heron")).toHaveFocus();
  });

  it("keeps the panel of a link open in a narrow window, and leads back to its row", async () => {
    onPhone();
    const router = await openAt("/units?open=Unit_Heron");
    const panel = within(screen.getByRole("dialog", { name: "Unit inspector" }));
    expect(router.state.location.search).toBe("?open=Unit_Heron");
    await click(panel.getByRole("button", { name: "Close inspector" }));
    expect(router.state.location.search).toBe("");
    expect(button("Heron")).toHaveFocus();
  });

  it("folds the filters on a phone, and takes one away with one press", async () => {
    onPhone();
    const router = await openAt("/units?faction=Faction_Lantern&era=5&health=10");
    expect(screen.queryByLabelText("Faction")).not.toBeInTheDocument();
    await click(button("Remove the filter By Era 5"));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&health=10");
    await click(button("Remove the filter Health ≥ 10"));
    // Not in the search box: that would open the keyboard of the phone.
    expect(screen.getByText(/ of \d+ units/)).toHaveFocus();
    await click(button("Filters (1)"));
    expect(screen.getByLabelText("Faction")).toHaveDisplayValue("Lantern Guild");
    expect(shownUnits()).toHaveLength(3);
  });

  it("offers the comparison on a phone as soon as something is ticked", async () => {
    onPhone();
    const router = await openAt("/units");
    expect(screen.queryByRole("region", { name: "Comparison" })).not.toBeInTheDocument();
    await click(screen.getByRole("checkbox", { name: /^Compare Heron/ }));
    const bar = within(screen.getByRole("region", { name: "Comparison" }));
    expect(bar.getByText("1 ticked:")).toBeInTheDocument();
    expect(bar.getByRole("button", { name: "Compare" })).toBeDisabled();
    await click(screen.getByRole("checkbox", { name: "Compare Beacon Lantern Guild" }));
    await click(bar.getByRole("button", { name: "Compare" }));
    expect(router.state.location.search).toBe("?compare=Unit_Heron%2CUnit_Beacon&at=3");
  });

  it("says on a phone when no more can be ticked", async () => {
    onPhone();
    localStorage.setItem("units.compared", JSON.stringify(["Unit_Beacon", "Unit_Drifter", "Unit_Heron", 7, "Seed"]));
    await openAt("/units");
    const bar = within(screen.getByRole("region", { name: "Comparison" }));
    expect(bar.getByText("4 is the most, so the other boxes are grey")).toBeInTheDocument();
    await click(screen.getByRole("checkbox", { name: /^Compare Heron/ }));
    expect(bar.getByText("3 ticked:")).toBeInTheDocument();
    await click(screen.getByRole("checkbox", { name: /^Compare Heron/ }));
    await click(bar.getByRole("button", { name: "Begin anew" }));
    expect(screen.queryByRole("checkbox", { checked: true })).not.toBeInTheDocument();
  });

  it("does not break on what the browser has kept", async () => {
    localStorage.setItem("units.compared", '{"a":1}');
    localStorage.setItem("units.compact", '"no"');
    await openAt("/units");
    expect(button("Compare: tick 2 to 4")).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Compact" })).not.toBeChecked();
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
    expect(inspector().getByRole("heading", { name: "Every Torchbearer unit" })).toBeInTheDocument();
    expect(inspector().getAllByText("Is seen from afar")).toHaveLength(1);
    expect(inspector().getByText('also listed as the ability "Shine"')).toBeInTheDocument();
    expect(inspector().queryByRole("heading", { name: "Abilities" })).not.toBeInTheDocument();
    expect(inspector().getByText("(40 + 10 × Lamp Posts) Labour")).toBeInTheDocument();
  });

  it("names the usual way to get a unit first", async () => {
    await openAt("/units?view=recruitment&q=drifter");
    // It also comes with a quest, but every player can win over the minor faction.
    expect(rowOf("Drifter")).toContain("Minor faction +2");
  });

  it("says in the row what unlocks a unit, for a phone without the title of the column", async () => {
    await openAt("/units?view=recruitment&q=beacon");
    expect(rowOf("Beacon").find((words) => words?.includes("Ground Lens"))).toMatch(/^Unlocked by Ground Lens/);
  });

  it("says what is not known, and never 0", async () => {
    await openAt("/units?open=Unit_Lighthouse");
    // Health, damage, defense, move and critical chance.
    expect(inspector().getAllByText("Not known")).toHaveLength(5);
    expect(inspector().getByText("No fixed Era: Oil Level, step 2 · Upkeep 9 Dust each turn")).toBeInTheDocument();
    // In the table once for the four values that stand together. That no Era is fixed is something else.
    expect(rowOf("Lighthouse")).toEqual(["Lantern Guild", "Torchbearer", "Specialization 2", "No fixed Era", "Fight values not known", "6", "Not known"]);
    // And something else again: the chance of the drifter is known, and it is 0.
    expect(rowOf("Drifter").slice(3, 8)).toEqual(["No fixed Era", "17", "1–23", "1", "None"]);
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

  it("shows what only one of them does, and what both do in one cell", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon");
    const row = (title: string) => within(compared().getByRole("row", { name: new RegExp(`^${title}`) }));
    // The class says what its abilities only repeat.
    expect(row("Abilities they share").getAllByRole("cell").map(wordsOf)).toEqual(["Torchbearer"]);
    expect(row("Only this unit").getAllByRole("cell").map(wordsOf)).toEqual(["Kindle+1 Range on everybodySudden Flash", "None"]);
  });

  it("says beside the tabs how a fight works, with the numbers of the game", async () => {
    await openAt("/units");
    const how = button("How a fight works");
    expect(how).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Defense takes a fixed amount off a hit")).toBeInTheDocument();

    await click(how);
    const part = (title: string) => wordsOf(screen.getByRole("heading", { name: title }).closest("section")!);
    expect(part("One hit")).toContain("What is left when Defense is as high as the Damage: Not known.");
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
      "the Units of the loser also lose 35% of their highest Health. With a minor faction in the fight the data says 90%; whose Units: Not known.",
    );
    expect(part("How it ends")).toContain("At most seven Battle Rounds, says the game's text");
    expect(part("Against the computer")).toContain("As an Owl+5% Health and +4% Damage+6.5% Health and +2% Damage");
    expect(part("Against the computer")).toContain("On Dozing your Units are the stronger ones.");
  });

  it("does not scroll past the text about a fight to the unit that the panel shows", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    await openAt("/units?explain=fight");
    expect(shownUnits()).toHaveLength(10);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("opens the text about a fight for whoever is sent there, and leads from it to who is good against a class", async () => {
    const router = await openAt("/units?explain=fight");
    expect(button("How a fight works")).toHaveAttribute("aria-expanded", "true");
    await click(button("Against Torchbearer"));
    expect(router.state.location.search).toBe("?q=against+torchbearer");
    expect(button("How a fight works")).toHaveAttribute("aria-expanded", "false");
    // Also after a reader has opened it by hand.
    await click(button("How a fight works"));
    await click(button("Against Heroes"));
    expect(button("How a fight works")).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves out what is not known of a fight, and asks nobody to believe a number", async () => {
    const fight: Fight = {
      strikingBack: null,
      charge: null,
      slippingAway: [],
      classBonuses: [],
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

  it("says in the comparison how a fight works, under the numbers", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon");
    await click(compared().getByRole("button", { name: "How a fight works" }));
    expect(compared().getByRole("heading", { name: "Striking back" })).toBeInTheDocument();
    expect(compared().getByText(/^This does not say who wins/)).toBeInTheDocument();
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
    await openAt("/units?view=abilities&open=Lamp");
    expect(inspector().getAllByText(/^Makes/).map(wordsOf)[0]).toBe("Makes Dazzled (+30% Critical, −20% Flames), then Shaded");
    expect(inspector().getAllByText(/\(\+30% Critical/)).toHaveLength(1);
    expect(rowOf("Lamp").join()).not.toContain("(");

    await click(screen.getByRole("checkbox", { name: /^Compare Lamp/ }));
    await click(screen.getByRole("checkbox", { name: /^Compare Torch/ }));
    await click(button("Compare (2)"));
    expect(compared().queryByText(/\(\+30% Critical/)).toBeInTheDocument();
  });

  it("does not say that only one unit has what two of three have", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon,Unit_Heron");
    expect(compared().getByRole("rowheader", { name: "Not shared by all" })).toBeInTheDocument();
  });

  it("compares prices at one Era, which stands in the address", async () => {
    // The beacon comes in Era 3, when its base form costs more than at the start.
    const units = answer.units.map((unit) => (unit.ref.key === "Unit_Beacon" ? { ...unit, era: 3 } : unit));
    answers.mockImplementation(() => Response.json({ ...answer, units }));
    const router = await openAt("/units?compare=Unit_Heron,Unit_Beacon");
    const prices = (title: string) =>
      within(compared().getByRole("row", { name: new RegExp(`^${title}`) })).getAllByRole("cell").map(wordsOf);
    // Without an Era in the address it is the first in which both can be had.
    expect(numberOf("Prices in Era", 3)).toHaveAttribute("aria-pressed", "true");
    expect(prices("Price")).toEqual(["150 Labour to recruit", "350 Copper · 5 Lamp Oil to specialize"]);
    expect(prices("Whole path")).toEqual(["150 Labour", "170 Labour · 350 Copper · 5 Lamp Oil"]);

    await click(numberOf("Prices in Era", 1));
    expect(router.state.location.search).toBe("?compare=Unit_Heron%2CUnit_Beacon&at=1");
    expect(prices("Whole path")).toEqual(["150 Labour from Era 3", "170 Labour · 350 Copper · 5 Lamp Oil from Era 3"]);

    await click(compared().getByRole("button", { name: "Close" }));
    expect(router.state.location.search).toBe("");
  });

  it("compares all units at one level of veterancy, with the values that each has in its own panel", async () => {
    await openAt("/units?open=Unit_Beacon");
    const fold = within(inspector().getByRole("table", { name: "By veterancy level" })).getAllByRole("row").slice(1);
    const inPanel = fold.map((row) => [...row.children].map(wordsOf).slice(0, 4));
    cleanup();

    const router = await openAt("/units?compare=Unit_Spark,Unit_Beacon,Unit_Lighthouse&at=1");
    const values = (title: string) => within(compared().getByRole("row", { name: new RegExp(`^${title}`) })).getAllByRole("cell").map(wordsOf);
    expect(numberOf("Veterancy level", 0)).toHaveAttribute("aria-pressed", "true");
    expect(values("Health")).toEqual(["31", "62+31", "Not known"]);
    expect(compared().queryByText(/does not say how/)).not.toBeInTheDocument();

    for (const [level, ...values] of inPanel) {
      await click(numberOf("Veterancy level", Number(level)));
      const ofBeacon = ["Health", "Damage", "Defense"].map((title) => compared().getByRole("row", { name: new RegExp(`^${title}`) }).children[2]);
      expect(ofBeacon.map((cell) => cell.firstChild?.textContent)).toEqual(values);
    }
    expect(new URLSearchParams(router.state.location.search).get("veterancy")).toBe("2");
    expect(values("Health")).toEqual(["38.75", "77.5+38.75", "Not known"]);
    expect(compared().getByText(/does not say how the game combines and rounds them/)).toBeInTheDocument();

    await click(numberOf("Veterancy level", 0));
    expect(router.state.location.search).toBe("?compare=Unit_Spark%2CUnit_Beacon%2CUnit_Lighthouse&at=1");
    await click(numberOf("Veterancy level", 1));
    await click(compared().getByRole("button", { name: "Close" }));
    expect(router.state.location.search).toBe("");
  });

  it("has no switch for the level when nothing is known of it, and none that an address has made up", async () => {
    await openAt("/units?compare=Unit_Spark,Unit_Beacon&veterancy=7");
    expect(numberOf("Veterancy level", 0)).toHaveAttribute("aria-pressed", "true");
    cleanup();
    forgetAll();
    answers.mockImplementation(() => Response.json({ ...answer, veterancy: null }));
    await openAt("/units?compare=Unit_Spark,Unit_Beacon&veterancy=2");
    expect(compared().queryByRole("group", { name: "Veterancy level" })).not.toBeInTheDocument();
    expect(compared().getByRole("row", { name: /^Health/ })).toHaveTextContent("Health3162+31");
  });

  it.each([
    ["the filter", "/units?era=5", 5],
    ["my game", "/units", 4],
  ])("compares at the Era of %s", async (_, address, era) => {
    localStorage.setItem("units.compared", '["Unit_Spark","Unit_Beacon"]');
    localStorage.setItem("myGame", '{"era":4}');
    const router = await openAt(address);
    await click(button("Compare (2)"));
    expect(new URLSearchParams(router.state.location.search).get("at")).toBe(`${era}`);
  });

  it("keeps up to four units for a comparison, whatever the filters show", async () => {
    await openAt("/units");
    for (const name of ["Beacon", "Drifter", "Heron", "Seed"]) {
      await click(screen.getByRole("checkbox", { name: new RegExp(`^Compare ${name}`) }));
    }
    expect(screen.getByRole("checkbox", { name: "Compare Fern Growers" })).toBeDisabled();
    expect(screen.getByText("4 is the most, so the other boxes are grey.")).toBeInTheDocument();
    expect(button("Begin anew")).toBeInTheDocument();
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Pruners"));
    await click(button("Remove Heron from comparison"));
    await click(button("Compare (3)"));
    expect(screen.getByRole("dialog", { name: "Compare units" })).toHaveTextContent("Seed");
    await click(button("Close"));
    await click(button("Clear all"));
    expect(screen.queryByRole("button", { name: "Clear all" })).not.toBeInTheDocument();
    expect(screen.getByText(/ of \d+ units/)).toHaveFocus();
  });

  /** Each row of a tree: its forms, and what the whole path costs. */
  const treeOf = (faction: string) =>
    within(screen.getByRole("table", { name: `Specialization Tree of ${faction}` }))
      .getAllByRole("row")
      .slice(1)
      .map((row) => [...within(row).queryAllByRole("button").map((form) => form.textContent), wordsOf(row.lastElementChild!)]);

  it("shows every unit once in the tree of its faction, with what each path costs", async () => {
    await openAt("/units?view=paths");
    expect(screen.getAllByRole("table", { name: /^Specialization Tree/ }).map((tree) => tree.getAttribute("aria-label"))).toEqual(
      ["Growers", "Lantern Guild", "Pruners", "Reed Folk", "units without a faction"].map((name) => `Specialization Tree of ${name}`),
    );
    expect(screen.getByRole("heading", { level: 2, name: "Growers 3" })).toBeInTheDocument();
    const cost = "Whole path 700 Copper · 10 Lamp Oil";
    expect(treeOf("Growers")).toEqual([
      ["Seed", "Fern", cost],
      // Moss comes from the same seed, whose cell reaches down to this row.
      ["Moss", cost],
    ]);
    expect(screen.getByRole("button", { name: "Seed" }).closest("td")).toHaveAttribute("rowspan", "2");
    expect(treeOf("Lantern Guild")).toEqual([
      ["Spark", "Beacon", "Lighthouse", "Whole path 100 Labour · 350 Copper · 5 Lamp Oil · 12 Moths"],
    ]);
  });

  it("mutes the forms that do not pass the filters, and leaves out a tree without one that does", async () => {
    await openAt("/units?view=paths&faction=major&era=1");
    expect(screen.getByText("Muted: not by Era 1")).toBeInTheDocument();
    // The lighthouse has no fixed Era, so it passes.
    expect(screen.getByText("2 of 10 units, 1 with no fixed Era")).toBeInTheDocument();
    expect(screen.getAllByRole("table", { name: /^Specialization Tree/ })).toHaveLength(1);
    expect(treeOf("Lantern Guild")[0]).toContain("Beacon");
    expect(screen.getByRole("heading", { level: 2, name: "Lantern Guild 2 of 3" })).toBeInTheDocument();

    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "kindle"));
    expect(screen.getByText("Muted: outside the filters")).toBeInTheDocument();
    await act(async () => userEvent.type(screen.getByLabelText("Search units and abilities"), "zzz"));
    expect(screen.getByText('No unit matches "kindlezzz".')).toBeInTheDocument();
  });

  it("ticks and opens a form in the tree", async () => {
    const router = await openAt("/units?view=paths");
    await click(screen.getByRole("checkbox", { name: "Compare Seed Growers" }));
    await click(screen.getByRole("checkbox", { name: "Compare Drifter" }));
    expect(button("Compare (2)")).toBeEnabled();
    await click(button("Heron"));
    expect(inspector().getByRole("heading", { name: "Heron" })).toBeInTheDocument();
    expect(router.state.location.search).toBe("?view=paths&open=Unit_Heron");
    expect(inspector().queryByRole("button", { name: "See its tree" })).not.toBeInTheDocument();
  });

  it("goes through all branches of the tree with the keys, and into the panel", async () => {
    await openAt("/units?view=paths");
    act(() => name("Fern").focus());
    await press("{ArrowDown}");
    expect(name("Moss")).toHaveFocus();
    // The tree of the next faction.
    await press("{ArrowDown}{Enter}");
    await press("{Enter}");
    expect(inspector().getByRole("heading", { name: "Spark" })).toHaveFocus();
    await press("{Escape}");
    expect(name("Spark")).toHaveFocus();
  });

  it.each([
    ["with the filters that show it", "/units?era=2&open=Unit_Beacon", "?era=2&open=Unit_Beacon&faction=Faction_Lantern&view=paths"],
    ["without those that hide it", "/units?era=1&q=heron&open=Unit_Beacon", "?open=Unit_Beacon&faction=Faction_Lantern&view=paths"],
    ["also without a faction", "/units?open=Unit_Drifter", "?open=Unit_Drifter&faction=none&view=paths"],
  ])("leads from a unit to its tree, %s", async (_, from, to) => {
    const router = await openAt(from);
    await click(inspector().getByRole("button", { name: "See its tree" }));
    expect(router.state.location.search).toBe(to);
  });

  it("leads to the tree on a phone, where the panel would cover it", async () => {
    onPhone();
    const router = await openAt("/units?open=Unit_Beacon");
    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "See its tree" }));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&view=paths");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens More for a step that an address asks for", async () => {
    await openAt("/units?tier=2");
    expect(screen.getByLabelText("Step")).toHaveDisplayValue("Specialization 2");
    expect(shownUnits()).toEqual(["Compare Lighthouse Lantern Guild"]);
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
  ])("still understands the old address %s", async (old, now) => {
    const sprouts = [grown("Sprout", growers), { ...grown("Sprout", pruners), ref: ref("unit", "Sprout", "Sprout_2") }];
    answers.mockImplementation(() => Response.json({ ...answer, units: [...answer.units, ...sprouts] }));
    const router = await openAt(old);
    expect(router.state.location.search).toBe(now);
  });

  it("offers a search when the unit of a link is gone, and the keys lead from there to the table", async () => {
    answers.mockImplementation((path) => (path.endsWith("/preview") ? new Response("", { status: 404 }) : Response.json(answer)));
    await openAt("/units?open=Unit_Candle");
    const box = inspector().getByRole("searchbox", { name: "Name" });
    expect(box).toHaveFocus();
    await press("x{Escape}");
    expect(box).toHaveFocus();
    await act(async () => userEvent.clear(box));
    await press("{Escape}");
    expect(name("Beacon")).toHaveFocus();
  });

  it("has the keyboard in a panel that covers the page, also before its answer is there", async () => {
    onPhone();
    answers.mockImplementation((path) => (path.endsWith("/preview") ? new Promise(() => undefined) : Response.json(answer)));
    await openAt("/units?open=Unit_Candle");
    expect(screen.getByText("Loading entry")).toBeInTheDocument();
    expect(document.querySelector("[data-inspector]")).toHaveFocus();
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
    expect(screen.getByText("1 of 10 units")).toBeInTheDocument();
  });

  it("brings the row of a link into view when the units come, and never again", async () => {
    const scrolled: string[] = [];
    // jsdom has no layout, so it cannot scroll.
    Element.prototype.scrollIntoView = function () {
      scrolled.push(within(this as HTMLElement).getByRole("checkbox").getAttribute("aria-label") ?? "");
    };
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "scrollIntoView"));
    let arrive = (_: Response) => {};
    answers.mockImplementation(() => new Promise((resolve) => (arrive = resolve)));
    await openAt("/units?open=Unit_Lighthouse");
    expect(scrolled).toEqual([]);
    await act(async () => arrive(Response.json(answer)));
    expect(scrolled).toEqual(["Compare Lighthouse Lantern Guild"]);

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
    await act(async () => userEvent.hover(inspector().getByRole("link", { name: "Reed Folk" })));
    expect(await screen.findByText("Up before the birds")).toBeInTheDocument();
    expect(answers).toHaveBeenLastCalledWith("/api/game/things/Faction_Reed/preview");
  });
});
