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

beforeEach(() => {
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
const table = () => within(page().getByRole("table", { name: "Traits for a custom faction" }));
const rowOf = (name: string) => table().getByRole("rowheader", { name: new RegExp(`^${name}`) }).closest("tr")!;
/** Without the box. */
const cellsOf = (name: string) => [...rowOf(name).children].slice(1).map(wordsOf);
const names = () => table().getAllByRole("rowheader").flatMap((name) => wordsOf(name.querySelector("th > strong > a")) ?? []);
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
      "Kitchen 3 no faction of the game begins with one",
      "School 2 you start with it; without the trait you research it",
      "Owl Court 2 for any affinity",
      "Reed Folk 1 1 only for the Reed Folk, the others for any affinity",
    ]);
    expect(cellsOf("No Lamps")).toEqual([
      "No Lamps",
      "It is dark at home.Closes for the whole game: Lamp Post, Soup Kitchen",
      "",
      "Lantern Guild: cannot have itNot with Rope at Once",
      "−5 points",
    ]);
    expect(cellsOf("Heavy Boots")[1]).toContain("−2 Songs on Dancers+4 Moss per open Window");
    expect(cellsOf("Borrowed Stare").slice(2)).toEqual(["Owl Court", "Already yours with the Owl Court", "20 points"]);
    expect(cellsOf("A Chair at the Top")[2]).toBe("No faction");
  });

  it("say what is left for them, as far as anybody knows", async () => {
    await openAt(listed);
    expect(page().getByText(/^Custom faction: 60 points/).closest("p")).toHaveTextContent(
      "Custom faction: 60 points. An affinity costs 10 to 20, Units 10, a Battle Affinity 10. " +
        "If the game counts them all, 20 to 30 points are left for traits. Not yet seen in the game. " +
        "A drawback costs points too. Only No Lamps gives points back.",
    );
  });

  it("say why an affinity cannot have one, and the shorter side of it", async () => {
    await openAt(listed);
    expect(cellsOf("Rope at Once")[3]).toBe("Reed Folk: researches it in Era 1Not with No Lamps");
    expect(cellsOf("Twin Mirrors")[3]).toBe("Owl Court: never has it");
    expect(cellsOf("Rushes")[3]).toBe("Only with the Reed Folk");
  });

  it("name the only affinity that can have one where most of them cannot", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "later", era: 2 },
      { affinity: affinity(2), why: "later", era: 2 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors")[3]).toBe("Only with the Lantern GuildAny other: researches it in Era 2");
  });

  it("say when an affinity researches something else of the same name", async () => {
    trait("Twin Mirrors").notWithAffinity = [
      { affinity: affinity(1), why: "ownVersion", era: 1 },
      { affinity: affinity(2), why: "later", era: 1 },
    ];
    await openAt(listed);
    expect(cellsOf("Twin Mirrors")[3]).toBe(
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
    expect(cellsOf("Heavy Boots")[1]).toContain(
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
    await act(async () => userEvent.type(page().getByRole("searchbox"), "songs"));
    expect(names()).toEqual(["Heavy Boots"]);
    expect(page().getByText("1 of 8 traits")).toBeInTheDocument();
    await act(async () => userEvent.clear(page().getByRole("searchbox")));
    await act(async () => userEvent.type(page().getByRole("searchbox"), "soup"));
    expect(names()).toEqual(["No Lamps", "Rope at Once"]);
  });

  it("stand in one list by their points, and in their groups again after the third press", async () => {
    const router = await openAt(listed);
    const points = () => table().getByRole("button", { name: /Points/ });
    await press(points());
    expect(names().slice(0, 3)).toEqual(["No Lamps", "Rushes", "Heavy Boots"]);
    expect(wordsOf(rowOf("Rushes").querySelector("th"))).toBe("Rushes Reed Folk");
    expect(router.state.location.search).toBe("?view=custom&sort=points");
    await press(points());
    expect(names()[0]).toBe("Borrowed Stare");
    await press(points());
    expect(headings()).toHaveLength(4);
  });

  it("have a place that a link can open", async () => {
    await openAt(`${listed}&open=Trait_AtOnce`);
    expect(scrolled.mock.lastCall?.[0]).toBe(document.getElementById("Trait_AtOnce"));
    expect(rowOf("Rope at Once")).toHaveAttribute("aria-current", "true");
    await press(within(rowOf("Rope at Once")).getByRole("link", { name: "No Lamps" }));
    expect(rowOf("No Lamps")).toHaveAttribute("aria-current", "true");
  });

  it("say so when a link opens one that is not here", async () => {
    await openAt(`${listed}&open=Trait_Sleepy`);
    expect(page().getByText(/^Sleepy says how the computer plays/)).toBeInTheDocument();
  });

  it("say so when a link opens one that is gone", async () => {
    await openAt(`${listed}&open=Trait_Gone`);
    expect(page().getByText(/^The trait of this address is not in the game/)).toBeInTheDocument();
  });
});

describe("what else a player chooses", () => {
  const cells = (name: string) =>
    [...page().getByRole("rowheader", { name }).closest("tr")!.children].map(wordsOf);

  it("is an affinity, the Units and a Battle Affinity, each with its price and what goes with it", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Affinity, Units and what else you choose" }));
    expect(cells("Lantern Guild")).toEqual([
      "Lantern Guild",
      "20 points. Lantern Guild keeps the Flame light on.Its only Units: Lamp Crew",
      "Lamp Crew, 10 points",
      "Night Eyes, 10 pointsThey see you first.",
    ]);
    expect(cells("Owl Court")[1]).toContain("15 points. Brings Stare, so you cannot buy Borrowed Stare.");
    expect(page().getByRole("link", { name: "Stare" })).toBeInTheDocument();
    expect(cells("Reed Folk")[1]).toBe("10 points. Its only Units: Bird Crew");
    expect(cells("Reed Folk")[2]).toBe("Bird Crew, 10 pointsOnly with the affinity of the Reed Folk");
    expect(page().getByRole("link", { name: "Bird Crew" })).toHaveAttribute("href", "/units?faction=Faction_Reed");
  });

  it("is a population, and no quests", async () => {
    await openAt(listed);
    await press(page().getByRole("button", { name: "Affinity, Units and what else you choose" }));
    const populations = page().getByRole("link", { name: "Populations" });
    expect(populations.closest("p")).toHaveTextContent("You choose one of 2 Populations, and none costs a point. You also choose a Leader.");
    expect(page().getByText("Nobody tells a story about you.")).toBeInTheDocument();
    expect(page().getByText("Whether you can choose it is Not known.").closest("section")).toHaveTextContent("Late Prize, 10 points");
  });
});

describe("a faction of one's own", () => {
  const box = (name: string) => table().getByRole("checkbox", { name: `Take ${name}` });
  const own = () => within(page().getByRole("region", { name: "Your own faction" }));
  const choose = (label: string, option: string) => act(async () => userEvent.selectOptions(own().getByRole("combobox", { name: label }), option));
  const sum = () => wordsOf(own().getByText(/ used, /).closest("p"));
  const bar = () => page().queryByRole("region", { name: "Points of your own faction" });
  const inBar = (name: string) => within(bar()!).getByRole("button", { name });
  const ticked = () => table().queryAllByRole("checkbox", { checked: true }).map((one) => one.getAttribute("aria-label"));

  it("is added up, and stands in the address", async () => {
    const router = await openAt(listed);
    expect(own().queryByText(/ used, /)).not.toBeInTheDocument();
    await choose("Affinity", "Lantern Guild, 20");
    await press(box("A Chair at the Top"));
    await press(box("Heavy Boots"));
    expect(sum()).toBe("Affinity 20 · Units 10 · Battle Affinity 10 · Traits 15 — 55 of 60 used, 5 left, if the game counts them all");
    expect(router.state.location.search).toBe("?view=custom&affinity=Faction_Lantern&take=Trait_Chair%2CTrait_Boots");
    await press(box("Heavy Boots"));
    expect(sum()).toContain("50 of 60 used, 10 left");
  });

  it("has the Units of one faction and the Battle Affinity of another", async () => {
    answer.battleAffinities[0].points = 20;
    const router = await openAt(listed);
    await choose("Units", "Lantern Guild: Lamp Crew, 10");
    expect(sum()).toContain("Affinity not chosen · Units 10 · Battle Affinity 10");
    await choose("Battle Affinity", "Lantern Guild: Night Eyes, 20");
    expect(sum()).toContain("Units 10 · Battle Affinity 20 · Traits 0 — 30 of 60 used");
    expect(router.state.location.search).toBe("?view=custom&units=Faction_Lantern&battle=Faction_Lantern");
    expect(within(own().getByRole("combobox", { name: "Battle Affinity" })).queryByRole("option", { name: /Late Prize/ })).not.toBeInTheDocument();
    await press(inBar("Clear"));
    expect(router.state.location.search).toBe("?view=custom");
  });

  it("says which Units cannot go with its affinity, until the player takes them out", async () => {
    await openAt(`${listed}&units=Faction_Reed&affinity=Faction_Lantern`);
    expect(own().getByText(/^Bird Crew need the affinity of the Reed Folk/)).toBeInTheDocument();
    await choose("Affinity", "Reed Folk, 10");
    expect(own().queryByText(/^Bird Crew/)).not.toBeInTheDocument();
    await choose("Units", "Lantern Guild: Lamp Crew, 10");
    const conflict = own().getByText(/^Lamp Crew cannot go with the Reed Folk/);
    await press(within(conflict).getByRole("button", { name: "Take it out" }));
    expect(own().getByRole("combobox", { name: "Units" })).toHaveDisplayValue("Choose some");
    expect(own().getByRole("combobox", { name: "Affinity" })).toHaveDisplayValue("Reed Folk, 10");
  });

  it("can cost too much: that locks nothing", async () => {
    await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Anybody,Trait_Chair`);
    expect(sum()).toContain("65 of 60 used, 5 points too many");
    expect(box("Heavy Boots")).not.toHaveAttribute("aria-disabled");
  });

  it("says what a trait gives back, and which affinity is missing", async () => {
    await openAt(`${listed}&take=Trait_NoLamps,Trait_Chair`);
    expect(sum()).toContain("Affinity not chosen · Units 10 · Battle Affinity 10 · Traits 5, of which −5 — 25 of 60 used, 35 left");
  });

  it("locks what cannot go with a trait that it has, and says why where the keyboard is", async () => {
    await openAt(listed);
    await press(box("No Lamps"));
    expect(box("Rope at Once")).toHaveAttribute("aria-disabled", "true");
    expect(box("Rope at Once")).toHaveAccessibleDescription("Not with No Lamps, which you have");
    act(() => box("Rope at Once").focus());
    await act(async () => userEvent.keyboard(" "));
    expect(box("Rope at Once")).toHaveFocus();
    expect(ticked()).toEqual(["Take No Lamps"]);
    await press(box("No Lamps"));
    await press(box("Rope at Once"));
    expect(box("No Lamps")).toHaveAccessibleDescription("Not with Rope at Once, which you have");
  });

  it("locks what cannot go with its affinity, and what needs another", async () => {
    await openAt(listed);
    expect(box("Rushes")).toHaveAccessibleDescription("Only with the Reed Folk");
    await choose("Affinity", "Owl Court, 15");
    expect(box("Twin Mirrors")).toHaveAccessibleDescription("Not with the Owl Court, your affinity");
    expect(box("Borrowed Stare")).toHaveAccessibleDescription("Already yours with the Owl Court, your affinity");
    expect(cellsOf("Borrowed Stare")[3]).toBe("Already yours with the Owl Court, your affinity");
    await choose("Affinity", "Reed Folk, 10");
    expect(box("Rushes")).not.toHaveAttribute("aria-disabled");
    expect(box("Twin Mirrors")).not.toHaveAttribute("aria-disabled");
  });

  it("keeps a trait that another affinity cannot have, until the player takes it out", async () => {
    await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Mirrors,Trait_Chair`);
    await choose("Affinity", "Owl Court, 15");
    expect(ticked()).toEqual(["Take Twin Mirrors", "Take A Chair at the Top"]);
    const conflict = own().getByText(/^Twin Mirrors cannot go with the Owl Court/);
    await press(within(conflict).getByRole("button", { name: "Take it out" }));
    expect(ticked()).toEqual(["Take A Chair at the Top"]);
    expect(page().getByText("8 traits")).toHaveFocus();
  });

  it("has to choose one of those that only its affinity has", async () => {
    const reeds = answer.groups.find(({ faction }) => faction?.name === "Reed Folk")!;
    const rushes = trait("Rushes");
    const moss: TraitForSale = { ...rushes, trait: { ...rushes.trait, ref: { kind: "trait", key: "Trait_Moss", name: "Moss" } }, notWith: [rushes.trait.ref] };
    rushes.notWith = [moss.trait.ref];
    reeds.traits.push(moss);
    await openAt(`${listed}&affinity=Faction_Reed`);
    expect(own().getByText(/^Choose one:/)).toHaveTextContent("Choose one: Rushes, Moss");
    await press(box("Moss"));
    expect(own().queryByText(/^Choose one:/)).not.toBeInTheDocument();
  });

  it("has the Units and the Battle Affinity too when it starts as a faction of the game", async () => {
    const router = await openAt(listed);
    await choose("Start as", "Lantern Guild");
    expect(router.state.location.search).toContain("affinity=Faction_Lantern&units=Faction_Lantern&battle=Faction_Lantern");
    expect(own().getByRole("combobox", { name: "Start as" })).toHaveDisplayValue("Lantern Guild");
    await choose("Units", "Reed Folk: Bird Crew, 10");
    expect(own().getByRole("combobox", { name: "Start as" })).toHaveDisplayValue("a faction");
  });

  it("can begin with the traits of a faction of the game, and Back brings the old ones back", async () => {
    trait("Anything Goes").factions = [affinity(1)];
    const router = await openAt(`${listed}&affinity=Faction_Lantern&take=Trait_Chair`);
    await choose("Start as", "Owl Court");
    // Another one of theirs comes with the affinity, so nobody can buy it.
    expect(ticked()).toEqual(["Take Anything Goes"]);
    expect(sum()).toContain("Affinity 15");
    expect(own().getByRole("combobox", { name: "Start as" })).toHaveDisplayValue("Owl Court");
    await press(box("Heavy Boots"));
    expect(own().getByRole("combobox", { name: "Start as" })).toHaveDisplayValue("a faction");
    await act(async () => router.navigate(-1));
    expect(ticked()).toEqual(["Take A Chair at the Top"]);
  });

  it("says when the game's own faction comes to more than a player has", async () => {
    trait("Anything Goes").factions = [affinity(1)];
    trait("Heavy Boots").factions = [affinity(1)];
    trait("A Chair at the Top").factions = [affinity(1)];
    await openAt(listed);
    await choose("Start as", "Owl Court");
    const words = "The game's own Owl Court come to 65 by this count. Whether the game counts the same way is not known.";
    expect(own().getByText(words)).toBeInTheDocument();
    await press(box("No Lamps"));
    expect(own().queryByText(words)).not.toBeInTheDocument();
  });

  it("can be all that the table shows, or what still fits", async () => {
    await openAt(`${listed}&affinity=Faction_Owl&take=Trait_Anybody`);
    await press(inBar("Mine 1"));
    expect(names()).toEqual(["Anything Goes"]);
    expect(page().getByText("1 of 8 traits")).toBeInTheDocument();
    await press(own().getByRole("checkbox", { name: "Only what fits, by our count" }));
    expect(inBar("Mine 1")).toHaveAttribute("aria-pressed", "false");
    // 10 points are left.
    expect(names()).toEqual(["Heavy Boots", "No Lamps", "Rope at Once", "A Chair at the Top"]);
    await press(box("A Chair at the Top"));
    expect(names()).toEqual(["No Lamps"]);
    await press(page().getByRole("button", { name: "Reset" }));
    expect(names()).toHaveLength(8);
  });

  it("says so when the filter leaves nothing", async () => {
    await openAt(`${listed}&show=mine`);
    expect(page().getByText(/^No trait of yours is here/)).toBeInTheDocument();
    await press(page().getByRole("button", { name: "Show all" }));
    expect(names()).toHaveLength(8);
  });

  it("can be cleared", async () => {
    const router = await openAt(`${listed}&affinity=Faction_Owl&take=Trait_Anybody&show=mine`);
    await press(inBar("Clear"));
    expect(router.state.location.search).toBe("?view=custom");
    expect(ticked()).toEqual([]);
  });

  it("says what a link has that the game has not", async () => {
    await openAt(`${listed}&affinity=Faction_Gone&units=Faction_Gone&battle=Faction_Gone&take=Trait_Boots,Trait_Gone`);
    expect(own().getByText("The affinity of this link is not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("The Units of this link are not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("The Battle Affinity of this link is not in the game any more.")).toBeInTheDocument();
    expect(own().getByText("One trait of this link is not in the game any more.")).toBeInTheDocument();
    expect(ticked()).toEqual(["Take Heavy Boots"]);
  });

  it("stays when a link leads to another row", async () => {
    const all = "affinity=Faction_Owl&units=Faction_Lantern&battle=Faction_Lantern&take=Trait_Boots";
    const router = await openAt(`${listed}&${all}`);
    await press(within(rowOf("Rope at Once")).getByRole("link", { name: "No Lamps" }));
    expect(rowOf("No Lamps")).toHaveAttribute("aria-current", "true");
    expect(router.state.location.search).toContain(all);
    expect(ticked()).toEqual(["Take Heavy Boots"]);
  });

  it("says all that its affinity does, opens and closes", async () => {
    await openAt(`${listed}&affinity=Faction_Reed`);
    const chosen = () => page().getByRole("region", { name: "Your affinity" });
    const row = (name: string) => wordsOf(within(chosen()).getByText(name, { selector: "dt" }).nextElementSibling);
    expect(chosen()).toHaveTextContent("Reed Folk 10 pointsThe Reed Folk cannot shout.+2 Songs at DuskThe game does not show this:+1 Damp if it rains");
    expect(row("Closes")).toBe("Buildings 1: Lamp Post");
    expect(row("Opens")).toBe("Nothing");
    await choose("Affinity", "Lantern Guild, 20");
    expect(row("Opens")).toBe("Faction actions 1: Signal FireTechnologies 1: Twin MirrorUnits 1: Lighthouse");
    await choose("Affinity", "Owl Court, 15");
    expect(row("Brings")).toBe("Stare, so you cannot buy Borrowed Stare.");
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
    await openAt(`${listed}&affinity=Faction_Reed`);
    const closes = within(page().getByRole("region", { name: "Your affinity" })).getByText("Closes", { selector: "dt" }).nextElementSibling!;
    expect([...closes.children].map(wordsOf)).toEqual([
      "Buildings 2: Lamp PostRope Loft, unless you take Heavy Boots",
      "Era effects 1: Long Evenings, Era 3: +1 Lamp, +2 Songs",
      "Treaties 1: Cold Porridge. That leaves Loud Bell. Only if somebody listens.",
    ]);
  });

  it("says what its affinity promises and only a trait does", async () => {
    const boots = trait("Heavy Boots").trait.ref;
    answer.affinities[2].remark = [{ text: "The free shoes come from " }, { text: boots.name, link: boots }, { text: "." }];
    await openAt(`${listed}&affinity=Faction_Reed`);
    const remark = page().getByText(/^The free shoes come from/);
    expect(remark.closest("p")).toHaveTextContent("The free shoes come from Heavy Boots. Take them if you want them.");
    await press(within(remark.closest("p")!).getByRole("link", { name: "Heavy Boots" }));
    expect(rowOf("Heavy Boots")).toHaveAttribute("aria-current", "true");
    await press(box("Heavy Boots"));
    expect(remark.closest("p")).toHaveTextContent(/shoes come from Heavy Boots\.$/);
  });

  it("can be sent to a friend, without what else stands in the address", async () => {
    const copied = vi.fn<(text: Promise<Blob>) => Promise<void>>().mockResolvedValue();
    vi.stubGlobal("ClipboardItem", class { constructor(readonly data: Record<string, Promise<Blob>>) {} });
    const write = ([{ data }]: { data: Record<string, Promise<Blob>> }[]) => copied(data["text/plain"]);
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { write } }));
    const link = "/factions?view=custom&affinity=Faction_Owl&units=Faction_Lantern&battle=Faction_Lantern&take=Trait_Boots";
    await openAt(`${link}&sort=points&show=mine&open=Trait_Boots`);
    await press(inBar("Copy link"));
    expect(await (await copied.mock.lastCall![0]).text()).toBe(window.location.origin + link);
    const news = () => within(bar()!).getByRole("status");
    expect(news()).toHaveTextContent("Link copied. Later changes need a new link.");
    await press(box("Heavy Boots"));
    expect(news()).toBeEmptyDOMElement();

    copied.mockRejectedValue(new DOMException("Not now", "NotAllowedError"));
    await press(inBar("Copy link"));
    expect(news()).toHaveTextContent("Your browser did not copy the link, so here it is.");
    const field = within(bar()!).getByRole<HTMLInputElement>("textbox", { name: "Link to this faction" });
    expect(field).toHaveFocus();
    expect(field.value).toContain("affinity=Faction_Owl");
  });

  it("has its sum at the lower edge as soon as something is chosen", async () => {
    await openAt(listed);
    expect(bar()).not.toBeInTheDocument();
    await press(box("Heavy Boots"));
    expect(bar()).toHaveTextContent("25 of 60 by our count");
    await press(inBar("Mine 1"));
    expect(names()).toEqual(["Heavy Boots"]);
    await press(inBar("Clear"));
    expect(bar()).not.toBeInTheDocument();
    expect(names()).toHaveLength(8);
  });
});
