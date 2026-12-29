import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { statusWords } from "@/game/answers/statusWords";
import { units } from "@/game/answers/units";
import type { EquipmentAnswer, Item } from "@/game/equipmentTypes";
import type { Hero } from "@/game/heroTypes";
import { forgetAll } from "@/game/load";
import { saveAs } from "@/game/saveAs";
import HeroesPage from "./HeroesPage";
import { invented } from "./invented";
import { inventedItems } from "./inventedItems";
import { knownItems, usualStart } from "./itemList";

vi.mock("@/game/saveAs");

// The page loads them once its list stands.
beforeAll(() => Promise.all([import("./HeroDetails"), import("./ItemDetails")]));

/** Undefined: the server does not answer. */
let equipment: EquipmentAnswer | undefined;
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  // As for a reader who has left them open.
  localStorage.setItem("filtersOpen", "true");
  equipment = inventedItems;
  vi.stubGlobal("fetch", async (path: string) => {
    const wanted = { "/api/game/equipment": equipment, "/api/game/units": units, "/api/game/heroes": invented }[path];
    return wanted ? Response.json(wanted) : new Response("", { status: 503 });
  });
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/heroes", element: <HeroesPage /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  return router;
}

const click = (target: Element) => act(async () => userEvent.click(target));
const type = (text: string) => act(async () => userEvent.type(screen.getByRole("searchbox"), text));
/** One of the filters at the left. */
const choose = (title: string, name: string) =>
  click(within(screen.getByRole("group", { name: title })).getByRole("button", { name: new RegExp(`^${name}`) }));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** An icon stands between two spaces. */
const wordsOf = (element: Element) => element.textContent?.replaceAll(/ {2}|\u00a0/g, " ").trim();
/** Every line of the table: the heading of a group, or only the name of an item. */
const shown = () =>
  within(screen.getByRole("table", { name: "Equipment" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => wordsOf(row.querySelector("[data-opens]") ?? row));
/** What the row of an item says, by the titles of the columns. */
const rowOf = (name: string) => {
  const row = button(name).closest("tr")!;
  const cells = within(row).getAllByRole("cell");
  return Object.fromEntries(cells.map((cell) => [cell.dataset.title, wordsOf(cell)]));
};
const details = () => within(screen.getByRole("region", { name: "Item details" }));
const fact = (title: string) => wordsOf(details().getByText(title, { selector: "dt" }).nextElementSibling!);
/** What it does, one of the list in the middle. */
const does = (title: string) => wordsOf(details().getByRole("heading", { name: title }).closest("li")!);

const tab = "/heroes?view=equipment";
const bows = ["Bows 2 for Fishers only", "All with Counts as a light: At night:Shines"];

/** The words behind a status come in an answer of their own. */
function withStatus(answer: EquipmentAnswer): EquipmentAnswer {
  const line = { text: [{ text: "Makes " }, { text: "Dazzled", link: { kind: "status", key: "Status_Dazzled", name: "Dazzled" } as const }] };
  return { ...answer, abilities: answer.abilities.map((one) => (one.ref.name === "Splash" ? { ...one, effects: [line] } : one)) };
}

describe("the equipment", () => {
  it("says in the panel what an ability and its status do, and in the row only the name of the ability", async () => {
    vi.stubGlobal("fetch", async (path: string) =>
      Response.json({ "/api/game/equipment": withStatus(inventedItems), "/api/game/statuses": statusWords }[path] ?? invented),
    );
    await openAt(`${tab}&open=Bottled%20Flash`);
    expect(does("Splash")).toContain("Makes Dazzled (+30% Critical, −20% Flames)");
    expect(rowOf("Bottled Flash").Abilities).toBe("Splash");
  });

  it("stands by type, the best first, and last what the chosen faction cannot get by itself", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(shown()).toEqual([
      "One-handed weapons 1 for Lamplighters only, most start with Silver Snuffer",
      "Silver Snuffer",
      ...bows,
      "Fishing Rod",
      "Eel Rod",
      "Armor 1 for every class",
      "Tin Coat",
      "Consumables 1 for every class",
      "Bottled Flash",
      "Only from quests of other factions 1",
      "Reed Rod",
      "Pets 1 only a look from your player profile, and they cannot be sold Show them",
    ]);
    expect(screen.getByText("6 items, 1 pet")).toBeInTheDocument();
  });

  it("says below the table that items cannot be bought", async () => {
    await openAt(tab);
    expect(screen.getByText(/^Items cannot be bought, and a sold item is gone\./)).toBeInTheDocument();
  });

  it("leaves for a class what it can wear: its own weapons, and what is for every class", async () => {
    const router = await openAt(tab);
    await choose("Class", "Lamplighters");
    expect(router.state.location.search).toBe("?view=equipment&class=Lamplighter");
    expect(shown().slice(0, -1)).toEqual([
      "One-handed weapons 1 for Lamplighters only, most start with Silver Snuffer",
      "Silver Snuffer",
      "Armor 1 for every class",
      "Tin Coat",
      "Consumables 1 for every class",
      "Bottled Flash",
    ]);
    expect(screen.getByText("3 of 6 items, 1 pet")).toBeInTheDocument();
    await choose("Class", "Fishers");
    expect(shown()).toContain("Eel Rod");
    expect(shown()).not.toContain("Silver Snuffer");
  });

  it("can be narrowed to one type, also to the pets, which then stand open", async () => {
    const router = await openAt(tab);
    await choose("Type", "Armor");
    expect(router.state.location.search).toBe("?view=equipment&type=armor");
    expect(shown()).toEqual(["Armor 1 for every class", "Tin Coat"]);
    await choose("Type", "Pets");
    expect(shown()).toContain("Firefly");
  });

  it("names what most of a class start with, and nothing where no item has more than half of them", () => {
    const [own, other] = [...knownItems(inventedItems)].filter(({ type }) => type === "bow");
    const fisher = invented.heroes.find(({ heroClass }) => heroClass === "Fisher")!;
    const wearing = (...gear: Item[]): Hero[] => gear.map(({ ref }) => ({ ...fisher, gear: [ref] }));
    const lamplighter: Hero = { ...fisher, heroClass: "Lamplighter", gear: [other.ref] };
    const start = (heroes: Hero[]) => usualStart([other, own], heroes, own)?.ref.name;
    expect(start([...wearing(own, own, other), lamplighter, lamplighter])).toBe(own.ref.name);
    expect(start(wearing(own, own, other, other))).toBeUndefined();
  });

  it("keeps the pets folded until somebody wants them", async () => {
    const router = await openAt(tab);
    expect(shown()).not.toContain("Firefly");
    await click(button("Show them"));
    expect(rowOf("Firefly")).toMatchObject({ Source: "Profile", "Sell price": "Cannot be sold" });
    expect(router.state.location.search).toBe("?view=equipment&pets=shown");
    await click(button("Hide them"));
    expect(shown()).not.toContain("Firefly");
    await type("firef");
    expect(shown()).toContain("Firefly");
    expect(screen.getByText("0 of 6 items, 1 pet")).toBeInTheDocument();
  });

  it("saves all items with the keys of their abilities, also the folded pets", async () => {
    await openAt(tab);
    await click(button("Save as CSV"));
    const [titles, ...rows] = vi.mocked(saveAs).mock.lastCall![1].replaceAll('"', "").trim().split("\r\n").map((row) => row.split(","));
    expect(rows.map(([key]) => key)).toHaveLength(inventedItems.items.length);
    expect(rows.map(([key]) => key)).toContain("Equipment_Firefly");
    const snuffer = rows.find(([key]) => key === "Equipment_Snuffer")!;
    expect(titles.flatMap((title, index) => (title.includes("bilities") ? [`${title}: ${snuffer[index]}`] : []))).toEqual([
      "Abilities: Blinding Glare",
      "Keys of the abilities: Ability_Glare",
    ]);
  });

  it("says in the row what an item adds, its abilities, where it can come from, and what it sells for", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(rowOf("Tin Coat")).toEqual({
      Defense: "+5",
      Strength: "",
      Patience: "",
      Wit: "",
      Warmth: "",
      Range: "",
      // It has no column of its own.
      Abilities: "+1 Move",
      // Two lines, and the details have the rest.
      Source: "Curiosity CrateFortress, danger 2 (and 4 more)",
      "Sell price": "10 Dust",
    });
    expect(rowOf("Silver Snuffer")).toMatchObject({
      Strength: "+2",
      Abilities: "Blinding Glare",
      Source: "Curiosity CrateFortress, danger 1 or 2 (and 3 more)",
    });
    expect(rowOf("Fishing Rod")).toMatchObject({ Range: "3", "Sell price": "Not known" });
  });

  it("says once what all of a type do, and again where that heading does not stand", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(rowOf("Eel Rod").Abilities).toBe("Steady Hand");
    expect(rowOf("Reed Rod")).toMatchObject({
      Abilities: "Counts as a lightSplash",
      Source: "Only from quests of Reed Folk",
    });
    await choose("Faction", "Reed Folk");
    expect(rowOf("Reed Rod")).toMatchObject({ Abilities: "Splash", Source: "Quest: Low Water" });
    // Pressed again it goes away.
    await choose("Faction", "Reed Folk");
    expect(rowOf("Reed Rod").Source).toBe("Quest of the Reed Folk: Low Water");
  });

  it("is sorted by a number with the highest first", async () => {
    const router = await openAt(`${tab}&class=Fisher`);
    const names = () => shown().filter((line) => line?.endsWith("Rod"));
    expect(names()).toEqual(["Fishing Rod", "Eel Rod", "Reed Rod"]);
    await click(button("Strength"));
    expect(names()).toEqual(["Reed Rod", "Eel Rod", "Fishing Rod"]);
    expect(router.state.location.search).toBe("?view=equipment&class=Fisher&sort=-might");
    await click(button("Strength"));
    expect(names()).toEqual(["Eel Rod", "Reed Rod", "Fishing Rod"]);
  });

  it("is found by what it does, and the row then shows that, with the right amount without the wrong one", async () => {
    await openAt(tab);
    await type("shield");
    expect(rowOf("Silver Snuffer").Abilities).toBe("Blinding GlareWhen looked at:Shield: 3 per Patience + 2 per WitHats help");
    await click(button(/^Blinding Glare/));
    expect(button("Remove the filter Blinding Glare")).toBeInTheDocument();
    expect(screen.getByText("1 of 6 items")).toBeInTheDocument();
  });

  it("is also found outside the filters", async () => {
    await openAt(`${tab}&class=Fisher&rarity=rare`);
    await type("snuffer");
    expect(screen.getByRole("status")).toHaveTextContent("snuffer: not among those rare for Fishers, shown from all equipment");
    expect(shown()).toContain("Silver Snuffer");
  });

  it("keeps the name of what is chosen when the search finds nothing that has it", async () => {
    await openAt(`${tab}&with=Splash&q=snuffer`);
    expect(button("Remove the filter Splash")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("snuffer: not among those with Splash, shown from all equipment");
  });

  it("leads to the tab that has what is searched, and out of filters that hide all", async () => {
    const router = await openAt(`${tab}&q=pike`);
    expect(screen.getByRole("link", { name: "Equipment (0)" })).toBeInTheDocument();
    expect(screen.getByText('No item matches "pike".')).toBeInTheDocument();
    await click(screen.getByRole("link", { name: "1 hero does." }));
    expect(button("Old Pike")).toBeInTheDocument();
    await act(async () => router.navigate(`${tab}&faction=Faction_Lantern&rarity=rare&with=Splash`));
    expect(screen.getByText("No item with these filters.")).toBeInTheDocument();
    await click(button("Without filters"));
    expect(router.state.location.search).toBe("?view=equipment&faction=Faction_Lantern");
    expect(button("Tin Coat")).toBeInTheDocument();
  });

  it.each([tab, `${tab}&q=tin`])("has a failure of its own, and the other tabs do without it: %s", async (address) => {
    equipment = undefined;
    await openAt(address);
    expect(screen.getByRole("alert")).toHaveTextContent("The equipment could not be loaded.");
    equipment = inventedItems;
    await click(button("Try again"));
    expect(button("Tin Coat")).toBeInTheDocument();
    await click(screen.getByRole("link", { name: /^Heroes/ }));
    expect(screen.getByRole("table", { name: "Heroes" })).toBeInTheDocument();
  });

  it("comes with the rules in the game's own words", async () => {
    await openAt(tab);
    expect(screen.getByText("Hats are sold at a", { exact: false }).closest("section")).toHaveTextContent(
      "SellingSell hats for Copper. A sold hat is gone.Hats are sold at a Lamp Post." +
        "The prices here are base prices, before the bonuses of your empire.",
    );
  });
});

describe("the details of an item", () => {
  it("compares it with what most heroes of its class start with", async () => {
    await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(details().getByText("Most Lamplighters start with it.")).toBeInTheDocument();
    expect(fact("Class")).toBe("Lamplighters only");
    // They stand in the row above.
    expect(details().queryByText("Bonus")).not.toBeInTheDocument();
    expect(details().queryByText("Sell price")).not.toBeInTheDocument();
  });

  it("has the values of the game's files once, under what it does", async () => {
    equipment = { ...inventedItems, items: inventedItems.items.map((item) => ({ ...item, inFiles: "values" })) };
    await openAt(`${tab}&open=Equipment_Snuffer`);
    const values = details().getByText("Values in the game's files");
    expect(values.compareDocumentPosition(details().getByText("Copy the key"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("says what all abilities do, and where it comes from only where the row does not say it", async () => {
    const abilities = () => details().getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    // Sorted, no heading says which ability all of a type have.
    await openAt(`${tab}&sort=name&open=Reed Rod`);
    expect(rowOf("Reed Rod").Abilities).toBe("Counts as a lightSplash");
    expect(abilities()).toEqual(["Counts as a light", "Splash"]);
    expect(details().queryByText("Source")).not.toBeInTheDocument();
    expect(within(button("Reed Rod").closest("tr")!).getByRole("link", { name: "Low Water" })).toHaveAttribute("href", "/quests/Low%20Water");
  });

  it("says also what the row would say where the filters hide the row", async () => {
    await openAt(`${tab}&type=armor&open=Equipment_Snuffer`);
    expect(details().getByText("Outside the current filters")).toBeInTheDocument();
    expect(details().getByText("Uncommon one-handed weapon")).toBeInTheDocument();
    expect([fact("Bonus"), fact("Sell price")]).toEqual(["+10 Defense, +2 Strength", "50 Dust"]);
  });

  it("names every faction after whose battle it can be found, under the line when they are many", async () => {
    const against = ["Reed Folk", "Owl Court", "Lantern Guild", "Marsh Choir"].map((name) => ({ key: name, name, kind: "majorFaction" as const }));
    equipment = { ...inventedItems, loot: inventedItems.loot.map((place) => (place.where === "battle" ? { ...place, against, names: ["Rats"] } : place)) };
    equipment.loot = equipment.loot.map((place, index, all) => (index === all.length - 1 ? { ...place, against: [], names: ["Owls"] } : place));
    await openAt(`${tab}&open=Tin Coat`);
    expect(fact("Source")).toContain(
      "After a battle with one of 4 factions, Rats or Owls, one of 2 itemsThe factions: Lantern Guild, Marsh Choir, Owl Court, Reed Folk",
    );
  });

  it("says what gives it for sure, after which answer of a quest, and for whom", async () => {
    await openAt(`${tab}&faction=Faction_Lantern&open=Tin Coat`);
    expect(fact("Source")).toBe(
      "In a Curiosity named Crate, one of 5 items" +
        "In a Fortress of danger level 2 (Old Cellar), one of 2 items" +
        // Two places of the answer with the same items.
        "After a battle with Lantern Guild, Marsh Choir, Rats or Owls, one of 2 items" +
        "4 heroes come with it" +
        "Quest: Dry Feet, if you choose Trust" +
        "Technology: Tailors, Era 2, gives it" +
        "Quest: High Water, not in every version of it, only for the Reed Folk" +
        "The game's data does not say how likely each is.",
    );
    await click(details().getByRole("link", { name: "4 heroes" }));
    expect(screen.getByRole("table", { name: "Heroes" })).toBeInTheDocument();
  });

  it("says of a quest that gives one of many how many there are, in the row and in the details", async () => {
    equipment = structuredClone(inventedItems);
    const rod = equipment.items.find(({ ref }) => ref.name === "Reed Rod")!;
    // The row does not say that only some versions of the quest have it, so the details name the quest again.
    rod.sources = rod.sources.map((source) => ({ ...source, oneOfSeveral: true, oneOf: 38, sometimes: true }));
    await openAt(`${tab}&open=${rod.ref.key}`);

    expect(rowOf("Reed Rod").Source).toBe("One of 38 from the quest Low Water (Reed Folk)");
    expect(fact("Source")).toContain("Quest: Low Water, one of 38 items");
  });

  it("says it in fewer words where the row has no room for all, and the details have the rest", async () => {
    equipment = structuredClone(inventedItems);
    const rod = equipment.items.find(({ ref }) => ref.name === "Reed Rod")!;
    const long = { key: "Long", name: "The Long Way Home", kind: "quest" as const };
    rod.sources = rod.sources.flatMap((source) => [source, { ...source, oneOf: 38, from: long }]);
    await openAt(`${tab}&open=${rod.ref.key}`);

    expect(rowOf("Reed Rod").Source).toBe("Quest: Low WaterQuest reward, one of 38");
    expect(fact("Source")).toContain("Quest: The Long Way Home, one of 38 items, only for the Reed Folk");
  });

  it("names the hero who comes with it, and leads to the skill that makes it", async () => {
    const router = await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(fact("Source")).toContain("Ember comes with it");
    expect(fact("Source")).toContain("Hero skill: Lantern Swing, can give it");
    await click(details().getByRole("link", { name: "Lantern Swing" }));
    expect(router.state.location.search).toContain("view=skills");
  });

  it("leads to that hero, and Back leads to the item again", async () => {
    const router = await openAt(`${tab}&open=Equipment_Snuffer`);
    await click(details().getByRole("link", { name: "Ember" }));
    expect(button("Ember")).toHaveAttribute("aria-expanded", "true");
    await act(async () => router.navigate(-1));
    expect(button("Silver Snuffer")).toHaveAttribute("aria-expanded", "true");
  });

  it("prints the right amount alone, and what the tooltip says at the foot of the page", async () => {
    await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(does("Blinding Glare")).toBe(
      "Blinding Glare Active, once in a battle, up to 2 tiles away, grows with Patience and WitWhen looked at:" +
        "Shield: 3 per Patience + 2 per WitHats help" +
        "By the game's rules this never happens:Can stare again",
    );
  });
});

it("leads from an item to the heroes who come with it", async () => {
  await openAt("/heroes?with=Equipment_Snuffer");
  expect(button("Remove the filter Silver Snuffer")).toBeInTheDocument();
  expect(button("Ember")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Old Pike" })).not.toBeInTheDocument();
});
