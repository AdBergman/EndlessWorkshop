import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { customFaction } from "@/game/answers/customFaction";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import type { CustomFactionAnswer, TraitForSale } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import type { Ref } from "@/game/types";
import "./CustomIndex"; // the page loads it when the tab is opened, and no test waits for that

let answer: CustomFactionAnswer;
const scrolled = vi.fn<(element: Element) => void>();

/** The title line leaves the window at its upper edge, or comes back. */
let goBy: (isGone: boolean) => void;
class Observer {
  constructor(tell: (entries: unknown[]) => void) {
    goBy = (isGone) => tell([{ isIntersecting: !isGone, boundingClientRect: { top: isGone ? -1 : 0 } }]);
  }
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  forgetAll();
  localStorage.clear();
  scrolled.mockReset();
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled(this);
  };
  answer = structuredClone(customFaction);
  vi.stubGlobal("fetch", async (address: string) => {
    const answers: Record<string, unknown> = { "/info": info, "/factions": factions, "/custom-faction": answer };
    return Response.json(answers[address.replace("/api/game", "")]);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("heading", { level: 1 });
  await act(async () => undefined);
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const page = () => within(screen.getByRole("main"));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const table = () => within(page().getByRole("table", { name: "Parts of a custom faction" }));
const rowOf = (name: string) => table().getByRole("button", { name }).closest("tr")!;
const cellsOf = (name: string) => [...rowOf(name).children].map(wordsOf);
const names = () => table().queryAllByRole("rowheader").flatMap((name) => wordsOf(name.querySelector("[data-opens]")) ?? []);
/** Only what stands in the groups of the traits. */
const traitNames = () => names().filter((name) => answer.groups.some(({ traits }) => traits.some(({ trait }) => trait.ref.name === name)));
const open = (name: string) => press(table().getByRole("button", { name }));
const details = () => within(page().getByRole("region", { name: "Part details" }));
/** What stands under the title of one of its sections. */
const section = (title: string) => wordsOf(details().getByRole("heading", { name: title }).closest("section"))!.slice(title.length);
const headings = () => table().getAllByRole("rowheader").filter((one) => one.getAttribute("scope") === "rowgroup").map(wordsOf);

const listed = "/factions?view=custom";
const trait = (name: string): TraitForSale => answer.groups.flatMap(({ traits }) => traits).find((one) => one.trait.ref.name === name)!;
const affinity = (index: number): Ref => answer.affinities[index].faction;

describe("the traits for a custom faction", () => {
  it("stand in the groups of the game, with all that they do, close and cost", async () => {
    await openAt("/factions");
    await press(page().getByRole("link", { name: "Custom faction" }));
    await page().findByRole("table");
    expect(headings()).toEqual([
      "Affinity 3 one, 10 to 20 points",
      "Units 2 those of one faction, 10 points",
      "Battle Affinity 2 one, 10 points",
      "Population 2 one, 0 points",
      "Traits: Kitchen 3 not in any faction of the game",
      "Traits: School 2 known from turn 1, otherwise to be researched",
      "Traits: Owl Court 2 for any affinity",
      "Traits: Reed Folk 1 1 only for the Reed Folk, the others for any affinity",
    ]);
    expect(cellsOf("No Lamps")).toEqual([
      "No Lamps",
      "It is dark at home.Not available for the whole game: Lamp Post, Soup Kitchen",
      "Lantern Guild: cannot have itExclusive with Rope at Once",
      "−5 points",
    ]);
    expect(cellsOf("Heavy Boots")[1]).toContain("−2 Songs on Dancers+4 Moss per open Window");
    expect(cellsOf("Borrowed Stare").slice(2)).toEqual(["Owl Court", "Already yours with the Owl Court", "20 points"]);
    expect(cellsOf("A Chair at the Top")[2]).toBe("–");
  });

  it("say what is left for them", async () => {
    await openAt(listed);
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("17 parts, 60 points");
    await press(page().getByRole("button", { name: "How a custom faction works" }));
    expect(page().getByText(/^A custom faction has 60 points/).closest("section")).toHaveTextContent(
      "A custom faction has 60 points. An affinity costs 10 to 20, Units 10, a Battle Affinity 10. " +
        "With one of each, 20 to 30 points are left for traits." +
        "Only what you have chosen counts here: the faction that the game starts from has no Units and no Battle Affinity. " +
        "The game's file does not say whether a faction can go without them." +
        "A drawback costs points too. Only No Lamps gives points back.",
    );
  });

  it("say why an affinity cannot have one, and the shorter side of it", async () => {
    await openAt(listed);
    expect(cellsOf("Rope at Once").at(-2)).toBe("Reed Folk: researches it in Era 1Exclusive with No Lamps");
    expect(cellsOf("Twin Mirrors").at(-2)).toBe("Owl Court: never has it");
    expect(cellsOf("Rushes").at(-2)).toBe("Only with the Reed Folk");
  });

  it("name the only affinity that can have one where most of them cannot", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "later", era: 2 },
      { affinity: affinity(2), why: "later", era: 2 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors").at(-2)).toBe("Only with the Lantern GuildAny other: researches it in Era 2");
  });

  it("say when an affinity researches something else of the same name", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "ownVersion", era: 1 },
      { affinity: affinity(2), why: "later", era: 1 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors").at(-2)).toBe(
      "Only with the Lantern GuildOwl Court: cannot start with it, researches a version of its own in Era 1Reed Folk: researches it in Era 1",
    );
  });

  it("say what the technology brings that they give", async () => {
    await openAt(listed);
    expect(cellsOf("Rope at Once")[1]).toContain("Unlocks Soup Kitchen, Dim the Lamps");
    expect(within(rowOf("Rope at Once")).getByRole("link", { name: "Soup Kitchen" })).toBeInTheDocument();
  });

  it("say when only their words close something, and who closes it", async () => {
    await openAt(listed);
    await open("Heavy Boots");
    expect(section("Not known")).toBe(
      "The game adds “Unable to build Lamp Post”, but in the file only the affinity of the Reed Folk closes it. With another affinity: Not known.",
    );
  });

  it("say when only a few factions could have what they close", async () => {
    trait("No Lamps").closes[0].onlyFor = [affinity(1)];
    await openAt(listed);
    expect(cellsOf("No Lamps")[1]).toContain("Lamp Post (only the Owl Court have it), Soup Kitchen");
  });

  it("can be searched by all that they say, and by the factions", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Filters" }));
    await act(async () => userEvent.type(page().getByRole("searchbox"), "songs"));
    // The affinity does something with them too.
    expect(names()).toEqual(["Reed Folk", "Heavy Boots"]);
    expect(page().getByText("2 of 17 parts")).toBeInTheDocument();
    await act(async () => userEvent.clear(page().getByRole("searchbox")));
    await act(async () => userEvent.type(page().getByRole("searchbox"), "soup"));
    expect(names()).toEqual(["No Lamps", "Rope at Once"]);
  });

  it("stand in one list by their points, and in their groups again after the third press", async () => {
    const router = await openAt(listed);
    const points = () => table().getByRole("button", { name: /Points/ });
    await press(points());
    expect(traitNames().slice(0, 3)).toEqual(["No Lamps", "Rushes", "Heavy Boots"]);
    expect(wordsOf(rowOf("Rushes").querySelector("th"))).toBe("RushesTraits: Reed Folk");
    expect(router.state.location.search).toBe("?view=custom&sort=points");
    await press(points());
    expect(traitNames()[0]).toBe("Borrowed Stare");
    await press(points());
    expect(headings()).toHaveLength(8);
  });

  it("have a place that a link can open", async () => {
    await openAt(`${listed}&open=Trait_AtOnce`);
    expect(rowOf("Rope at Once")).toHaveAttribute("aria-current", "true");
    await press(within(rowOf("Rope at Once")).getByRole("link", { name: "No Lamps" }));
    expect(rowOf("No Lamps")).toHaveAttribute("aria-current", "true");
  });

  it("say so when a link opens one that is not here", async () => {
    await openAt(`${listed}&open=Trait_Sleepy`);
    expect(page().getByText(/^Sleepy says how the AI plays/)).toBeInTheDocument();
  });

  it("say so when a link opens one that is gone", async () => {
    await openAt(`${listed}&open=Trait_Gone`);
    expect(page().getByText(/^The part of this address is not in the game/)).toBeInTheDocument();
  });
});

describe("what else a player chooses", () => {
  it("is an affinity, the Units and a Battle Affinity, each with its price and what goes with it", async () => {
    await openAt(listed);
    expect(cellsOf("Lantern Guild")).toEqual(["Lantern Guild", "Lantern Guild keeps the Flame light on.", "Its only Units: Lamp Crew", "20 points"]);
    expect(cellsOf("Owl Court").at(-2)).toBe("Its only Units: Lamp CrewBrings Stare, so you cannot buy Borrowed Stare.");
    expect(within(rowOf("Owl Court")).getByRole("link", { name: "Stare" })).toBeInTheDocument();
    expect(cellsOf("Bird Crew")).toEqual(["Bird Crew", "The units of the Reed Folk", "Reed Folk", "Only with the affinity of the Reed Folk", "10 points"]);
    expect(page().getByRole("link", { name: "The units of the Reed Folk" })).toHaveAttribute("href", "/units?faction=Faction_Reed");
    expect(cellsOf("Night Eyes")).toEqual(["Night Eyes", "They see you first.", "Lantern Guild", "", "10 points"]);
    expect(cellsOf("Late Prize").at(-2)).toBe("A quest gives it. Whether you can choose it is Not known");
  });

  it("is a Population and a Leader, and no quests", async () => {
    const router = await openAt(listed);
    expect(cellsOf("Toads")).toEqual(["Toads", "−1 Copper on Reed Torch+2 Naps on Loafers", "Marsh Choir", "", "0 points"]);
    await press(table().getByRole("checkbox", { name: "Take Toads" }));
    await press(table().getByRole("checkbox", { name: "Take Wicks" }));
    expect(router.state.location.search).toBe("?view=custom&people=Population_Wicks");
    await press(page().getByRole("button", { name: "How a custom faction works" }));
    const populations = page().getByRole("link", { name: "Populations" });
    expect(populations.closest("p")).toHaveTextContent(/^You choose one of 2 Populations\./);
    const leaders = page().getByText(/^You also choose a Leader/).nextElementSibling!;
    expect([...leaders.children].map(wordsOf)).toEqual(["Keeper Oda (Lantern Guild)", "Old Rushes (Reed Folk)"]);
    expect(page().getByText("Nobody tells a story about you.")).toBeInTheDocument();
  });

  it("can be the only thing that the table shows", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Filters" }));
    await press(page().getByRole("button", { name: "Battle Affinity 2" }));
    expect(names()).toEqual(["Night Eyes", "Late Prize"]);
    await press(page().getByRole("button", { name: "Take all filters off" }));
    expect(names()).toHaveLength(17);
  });

  it("has no column for the factions where no part of the table says any", async () => {
    await openAt(`${listed}&group=affinity`);
    expect(table().queryByRole("columnheader", { name: "Factions" })).not.toBeInTheDocument();
    await press(page().getByRole("button", { name: /^Remove the filter/ }));
    expect(table().getByRole("columnheader", { name: "Factions" })).toBeInTheDocument();
    // The effect has its room in the groups without any.
    const effect = within(rowOf("Lantern Guild")).getAllByRole("cell")[0];
    expect(effect).toHaveAttribute("colspan", "2");
  });
});

describe("a faction of one's own", () => {
  const box = (name: string) => table().getByRole("checkbox", { name: `Take ${name}` });
  const parts = () => page().queryByRole("button", { name: "Your parts" });
  /** What opens from there. It stays open until somebody presses outside it. */
  const own = () => within(page().getByRole("region", { name: "Your own faction" }));
  const look = async () => {
    if (parts()!.getAttribute("aria-expanded") === "false") await press(parts()!);
  };
  const startAs = () => page().getByRole("combobox", { name: "Start as" });
  const start = (faction: string) => act(async () => userEvent.selectOptions(startAs(), faction));
  const sum = () => page().getByRole("heading", { level: 1 }).textContent;
  const costs = async () => {
    await look();
    return ["Affinity", "Units", "Battle Affinity", "Population", "Traits"].map((of) => wordsOf(own().getByText(of).closest("li")));
  };
  const pressInParts = async (name: string) => {
    await look();
    await press(own().getByRole("button", { name }));
  };
  const ticked = () => table().queryAllByRole("checkbox", { checked: true }).map((one) => one.getAttribute("aria-label")!.replace("Take ", ""));

  it("is added up, and stands in the address", async () => {
    const router = await openAt(listed);
    expect(parts()).not.toBeInTheDocument();
    await press(box("Lantern Guild"));
    await press(box("A Chair at the Top"));
    await press(box("Heavy Boots"));
    expect(sum()).toBe("25 of 60 points left");
    // What is not chosen says what it will cost, and does not count.
    expect(await costs()).toEqual([
      "AffinityLantern Guild20",
      "Unitsnot chosen, 10 points",
      "Battle Affinitynot chosen, 10 points",
      "Populationnot chosen, 0 points",
      "Traits15",
    ]);
    expect(router.state.location.search).toBe("?view=custom&affinity=Faction_Lantern&take=Trait_Chair%2CTrait_Boots");
    await press(box("Heavy Boots"));
    expect(sum()).toBe("30 of 60 points left");
  });

  it("has the Units of one faction and the Battle Affinity of another", async () => {
    answer.battleAffinities[0].points = 20;
    const router = await openAt(listed);
    await press(box("Lamp Crew"));
    expect((await costs()).slice(0, 3)).toEqual([
      "Affinitynot chosen, 10 to 20 points",
      "UnitsLamp Crew10",
      "Battle Affinitynot chosen, 10 to 20 points",
    ]);
    await press(box("Night Eyes"));
    expect((await costs())[2]).toBe("Battle AffinityNight Eyes20");
    expect(sum()).toBe("30 of 60 points left");
    expect(router.state.location.search).toBe("?view=custom&units=Faction_Lantern&battle=Faction_Lantern");
    expect(box("Late Prize")).toHaveAttribute("aria-disabled", "true");
    await pressInParts("Clear");
    expect(router.state.location.search).toBe("?view=custom");
  });

  it("says which Units cannot go with its affinity, until the player takes them out", async () => {
    await openAt(`${listed}&units=Faction_Reed&affinity=Faction_Lantern`);
    const besideTheSum = () => page().queryByText("One part does not fit");
    expect(besideTheSum()).toBeInTheDocument();
    await look();
    expect(own().getByText(/^Bird Crew need the affinity of the Reed Folk/)).toBeInTheDocument();
    // Another affinity takes the place of the first.
    await press(box("Reed Folk"));
    expect(ticked()).toEqual(["Reed Folk", "Bird Crew"]);
    expect(besideTheSum()).not.toBeInTheDocument();
    await look();
    expect(own().queryByText(/^Bird Crew need/)).not.toBeInTheDocument();
    expect(box("Lamp Crew")).toHaveAccessibleDescription("Exclusive with the Reed Folk, your affinity");
    await press(box("Lantern Guild"));
    await look();
    const conflict = own().getByText(/^Bird Crew need the affinity of the Reed Folk/);
    await press(within(conflict).getByRole("button", { name: "Take it out" }));
    expect(ticked()).toEqual(["Lantern Guild"]);
  });

  it("can cost too much: that locks nothing", async () => {
    await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Anybody,Trait_Chair,Trait_Borrowed`);
    expect(sum()).toBe("5 points too many");
    expect(box("Heavy Boots")).not.toHaveAttribute("aria-disabled");
  });

  it("says what a trait gives back, and which affinity is missing", async () => {
    await openAt(`${listed}&take=Trait_NoLamps,Trait_Chair`);
    expect((await costs()).at(-1)).toBe("Traitsof which −55");
    expect(sum()).toBe("55 of 60 points left");
  });

  it("locks what cannot go with a trait that it has, and says why where the keyboard is", async () => {
    await openAt(listed);
    await press(box("No Lamps"));
    expect(box("Rope at Once")).toHaveAttribute("aria-disabled", "true");
    expect(box("Rope at Once")).toHaveAccessibleDescription("Exclusive with No Lamps, which you have");
    act(() => box("Rope at Once").focus());
    await act(async () => userEvent.keyboard(" "));
    expect(box("Rope at Once")).toHaveFocus();
    expect(ticked()).toEqual(["No Lamps"]);
    await press(box("No Lamps"));
    await press(box("Rope at Once"));
    expect(box("No Lamps")).toHaveAccessibleDescription("Exclusive with Rope at Once, which you have");
  });

  it("locks what cannot go with its affinity, and what needs another", async () => {
    await openAt(listed);
    expect(box("Rushes")).toHaveAccessibleDescription("Only with the Reed Folk");
    await press(box("Owl Court"));
    expect(box("Twin Mirrors")).toHaveAccessibleDescription("Exclusive with the Owl Court, your affinity");
    expect(box("Borrowed Stare")).toHaveAccessibleDescription("Already yours with the Owl Court, your affinity");
    expect(cellsOf("Borrowed Stare").at(-2)).toBe("Already yours with the Owl Court, your affinity");
    await press(box("Reed Folk"));
    expect(box("Rushes")).not.toHaveAttribute("aria-disabled");
    expect(box("Twin Mirrors")).not.toHaveAttribute("aria-disabled");
  });

  it("keeps a trait that another affinity cannot have, until the player takes it out", async () => {
    await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Mirrors,Trait_Chair`);
    // The row says it before anybody takes it.
    expect(cellsOf("Owl Court").at(-2)).toContain("Twin Mirrors cannot go with the Owl Court");
    await press(box("Owl Court"));
    expect(ticked()).toEqual(["Owl Court", "Twin Mirrors", "A Chair at the Top"]);
    await look();
    const conflict = own().getByText(/^Twin Mirrors cannot go with the Owl Court/);
    await press(within(conflict).getByRole("button", { name: "Take it out" }));
    expect(ticked()).toEqual(["Owl Court", "A Chair at the Top"]);
    expect(page().getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("has to choose one of those that only its affinity has", async () => {
    const reeds = answer.groups.find(({ faction }) => faction?.name === "Reed Folk")!;
    const rushes = trait("Rushes");
    const moss: TraitForSale = { ...rushes, trait: { ...rushes.trait, ref: { kind: "trait", key: "Trait_Moss", name: "Moss" } }, notWith: [rushes.trait.ref] };
    rushes.notWith = [moss.trait.ref];
    reeds.traits.push(moss);
    await openAt(`${listed}&affinity=Faction_Reed&units=Faction_Lantern`);
    expect(page().getByText("2 things to sort out")).toBeInTheDocument();
    await look();
    await press(own().getByRole("button", { name: "Take it out" }));
    expect(page().getByText("One trait still to choose")).toBeInTheDocument();
    await look();
    expect(own().getByText(/^Choose one:/)).toHaveTextContent("Choose one: Rushes, Moss");
    await press(box("Moss"));
    await look();
    expect(own().queryByText(/^Choose one:/)).not.toBeInTheDocument();
  });

  it("has the Units, the Battle Affinity and the Population too when it starts as a faction of the game", async () => {
    const router = await openAt(listed);
    await start("Lantern Guild");
    expect(router.state.location.search).toContain("affinity=Faction_Lantern&units=Faction_Lantern&battle=Faction_Lantern&people=Population_Wicks");
    await look();
    expect(startAs()).toHaveDisplayValue("Lantern Guild");
    await press(box("Lamp Crew"));
    await look();
    expect(startAs()).toHaveDisplayValue("a faction");
  });

  it("can begin with the traits of a faction of the game, and Back brings the old ones back", async () => {
    trait("Anything Goes").factions = [affinity(1)];
    const router = await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Chair`);
    await look();
    await start("Owl Court");
    // Another one of theirs comes with the affinity, so nobody can buy it.
    expect(ticked()).toEqual(["Owl Court", "Anything Goes"]);
    expect((await costs())[0]).toBe("AffinityOwl Court15");
    expect(startAs()).toHaveDisplayValue("Owl Court");
    await press(box("Heavy Boots"));
    await look();
    expect(startAs()).toHaveDisplayValue("a faction");
    await act(async () => router.navigate(-1));
    expect(ticked()).toEqual(["Lantern Guild", "A Chair at the Top"]);
  });

  it("says when the game's own faction comes to more than a player has", async () => {
    trait("Anything Goes").factions = [affinity(1)];
    trait("Heavy Boots").factions = [affinity(1)];
    Object.assign(trait("A Chair at the Top"), { factions: [affinity(1)], points: 40 });
    await openAt(listed);
    await start("Owl Court");
    const words = "The game's own Owl Court come to 75 by this count. Whether the game counts the same way is not known.";
    expect(page().getByText(words)).toBeInTheDocument();
    await press(box("No Lamps"));
    expect(page().queryByText(words)).not.toBeInTheDocument();
  });

  it("can be all that the table shows, or what still fits", async () => {
    trait("A Chair at the Top").points = 25;
    await openAt(`${listed}&affinity=Faction_Owl&take=Trait_Anybody`);
    await pressInParts("Mine");
    expect(names()).toEqual(["Owl Court", "Anything Goes"]);
    expect(page().getByText("2 of 17 parts")).toBeInTheDocument();
    await pressInParts("Fitting");
    expect(own().getByRole("button", { name: "Mine" })).toHaveAttribute("aria-pressed", "false");
    // 30 points are left, and then 5.
    expect(names()).toEqual(["Lamp Crew", "Night Eyes", "Wicks", "Toads", "Heavy Boots", "No Lamps", "Rope at Once", "A Chair at the Top"]);
    await press(box("A Chair at the Top"));
    expect(names()).toEqual(["Wicks", "Toads", "Heavy Boots", "No Lamps"]);
    await press(page().getByRole("button", { name: "Remove the filter Fitting parts" }));
    expect(names()).toHaveLength(17);
  });

  it("says so when the filter leaves nothing", async () => {
    await openAt(`${listed}&show=mine`);
    expect(page().getByText("No part with these filters.")).toBeInTheDocument();
    await press(page().getByRole("button", { name: "Without filters" }));
    expect(names()).toHaveLength(17);
  });

  it("can be cleared", async () => {
    const router = await openAt(`${listed}&affinity=Faction_Owl&take=Trait_Anybody&show=mine`);
    await pressInParts("Clear");
    expect(router.state.location.search).toBe("?view=custom");
    expect(ticked()).toEqual([]);
  });

  it("says what a link has that the game has not", async () => {
    await openAt(`${listed}&affinity=Faction_Gone&units=Faction_Gone&battle=Faction_Gone&people=Gone&take=Trait_Boots,Trait_Gone`);
    await look();
    expect(own().getByText("The affinity of this link is not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("The Units of this link are not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("The Battle Affinity of this link is not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("The Population of this link is not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("One trait of this link is not in the game any more.")).toBeInTheDocument();
    expect(ticked()).toEqual(["Heavy Boots"]);
  });

  it("stays when a link leads to another row", async () => {
    const all = "affinity=Faction_Owl&units=Faction_Lantern&battle=Faction_Lantern&take=Trait_Boots";
    const router = await openAt(`${listed}&${all}`);
    await press(within(rowOf("Rope at Once")).getByRole("link", { name: "No Lamps" }));
    expect(rowOf("No Lamps")).toHaveAttribute("aria-current", "true");
    expect(router.state.location.search).toContain(all);
    expect(ticked()).toEqual(["Owl Court", "Lamp Crew", "Night Eyes", "Heavy Boots"]);
  });

  it("says all that its affinity does, opens and closes", async () => {
    await openAt(`${listed}&open=Faction_Reed`);
    // No sentence of the game says it in short.
    expect(cellsOf("Reed Folk")[1]).toContain("The Reed Folk cannot shout.");
    expect(section("Effect")).toBe("The Reed Folk cannot shout.+2 Songs at DuskNot shown in the game:+1 Damp if it rains");
    expect(section("Not available")).toBe("Buildings 1: Lamp Post");
    expect(section("Unlocks")).toBe("–");
    expect(details().getByRole("link", { name: "The page of the Reed Folk" })).toHaveAttribute("href", "/factions/Faction_Reed");
    await open("Lantern Guild");
    expect(section("Unlocks")).toBe("Faction actions 1: Signal FireTechnologies 1: Twin MirrorUnits 1: Lighthouse");
  });

  it("says what a player goes without, where the name alone does not", async () => {
    const barter = trait("Heavy Boots").trait.ref;
    const thing = (kind: Ref["kind"], name: string): Ref => ({ kind, key: name, name });
    const plain = { effects: [], unless: [], instead: [] };
    answer.affinities[2].closes.push(
      { ...plain, thing: thing("improvement", "Rope Loft"), unless: [barter] },
      { ...plain, thing: thing("eraEffect", "Long Evenings"), era: 3, effects: [{ text: [{ text: "+1 Lamp" }] }, { text: [{ text: "+2 Songs" }] }] },
      { ...plain, thing: thing("treaty", "Cold Porridge"), instead: [{ treaty: thing("treaty", "Loud Bell"), words: "Only if somebody listens." }] },
    );
    await openAt(`${listed}&open=Faction_Reed`);
    const closes = details().getByRole("heading", { name: "Not available" }).closest("section")!;
    expect([...closes.children].slice(1).map(wordsOf)).toEqual([
      "Buildings 2: Lamp PostRope Loft, unless you take Heavy Boots",
      "Era effects 1: Long Evenings, Era 3: +1 Lamp, +2 Songs",
      "Treaties 1: Cold Porridge. That leaves Loud Bell. Only if somebody listens.",
    ]);
  });

  it("says what its affinity promises and only a trait does", async () => {
    const boots = trait("Heavy Boots").trait.ref;
    answer.affinities[2].remark = [{ text: "The free shoes come from " }, { text: boots.name, link: boots }, { text: "." }];
    await openAt(`${listed}&open=Faction_Reed`);
    const remark = page().getByText(/^The free shoes come from/);
    expect(remark.closest("p")).toHaveTextContent("The free shoes come from Heavy Boots. Take them if you want them.");
    await press(box("Heavy Boots"));
    expect(remark.closest("p")).toHaveTextContent(/shoes come from Heavy Boots\.$/);
    await press(within(remark.closest("p")!).getByRole("link", { name: "Heavy Boots" }));
    expect(rowOf("Heavy Boots")).toHaveAttribute("aria-current", "true");
  });

  it("can be sent to a friend, without what else stands in the address", async () => {
    const copied = vi.fn<(text: Promise<Blob>) => Promise<void>>().mockResolvedValue();
    vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
    const write = ([{ data }]: { data: Record<string, Promise<Blob>> }[]) => copied(data["text/plain"]);
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { write } }));
    const link = "/factions?view=custom&affinity=Faction_Owl&units=Faction_Lantern&battle=Faction_Lantern&take=Trait_Boots";
    await openAt(`${link}&sort=points&show=mine&open=Trait_Boots`);
    await pressInParts("Copy link");
    expect(await (await copied.mock.lastCall![0]).text()).toBe(window.location.origin + link);
    const news = () => own().getByRole("status");
    expect(news()).toHaveTextContent("Link copied. Later changes need a new link.");
    await press(box("Heavy Boots"));
    await look();
    expect(news()).toBeEmptyDOMElement();

    copied.mockRejectedValue(new DOMException("Not now", "NotAllowedError"));
    await pressInParts("Copy link");
    expect(news()).toHaveTextContent("Your browser did not copy the link, so here it is.");
    const field = own().getByRole<HTMLInputElement>("textbox", { name: "Link to this faction" });
    expect(field).toHaveFocus();
    expect(field.value).toContain("affinity=Faction_Owl");
  });

  it("has its sum for a title as soon as something is chosen, and says by whose count it is", async () => {
    await openAt(listed);
    expect(parts()).not.toBeInTheDocument();
    await press(box("Heavy Boots"));
    expect(sum()).toBe("55 of 60 points left");
    await pressInParts("Mine");
    expect(own().getByText("By our count.")).toBeInTheDocument();
    expect(names()).toEqual(["Heavy Boots"]);
    // The title does not say any more how much is left.
    expect(page().getByRole("list", { name: "Filters that are on" })).toHaveTextContent("1 of 17 parts");
    await pressInParts("Clear");
    expect(parts()).not.toBeInTheDocument();
    expect(names()).toHaveLength(17);
  });

  it("keeps its sum in view when the title has gone by, with all that opens from there", async () => {
    await openAt(`${listed}&affinity=Faction_Lantern&units=Faction_Reed`);
    const words = "30 of 60 points left";
    expect(page().getAllByText(words)).toHaveLength(1);
    act(() => goBy(true));
    expect(page().getAllByText(words)).toHaveLength(2);
    expect(page().getAllByText("One part does not fit")).toHaveLength(2);
    await press(page().getAllByRole("button", { name: "Your parts" })[1]);
    await press(own().getByRole("button", { name: "Take it out" }));
    expect(ticked()).toEqual(["Lantern Guild"]);
    act(() => goBy(false));
    expect(page().getAllByText("40 of 60 points left")).toHaveLength(1);
  });
});
