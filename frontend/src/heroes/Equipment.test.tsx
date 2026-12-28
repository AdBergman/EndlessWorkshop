import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { statusWords } from "@/game/answers/statusWords";
import type { EquipmentAnswer, Item } from "@/game/equipmentTypes";
import type { Hero } from "@/game/heroTypes";
import { forgetAll } from "@/game/load";
import HeroesPage from "./HeroesPage";
import { invented } from "./invented";
import { inventedItems } from "./inventedItems";
import { knownItems, usualStart } from "./itemList";

/** Undefined: the server does not answer. */
let equipment: EquipmentAnswer | undefined;
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  equipment = inventedItems;
  vi.stubGlobal("fetch", async (path: string) => {
    const wanted = path === "/api/game/equipment" ? equipment : invented;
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
const choose = (label: string, name: string) => act(async () => userEvent.selectOptions(screen.getByLabelText(label), name));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** An icon stands between two spaces. */
const wordsOf = (element: Element) => element.textContent?.replaceAll("  ", " ");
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
const inspector = () => within(screen.getByRole("complementary", { name: "Item inspector" }));
const section = (title: string) => wordsOf(inspector().getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

const tab = "/heroes?view=equipment";
const bows = ["Bows 2 for Fishers only", "All with Counts as a light: At night: Shines"];

/** The words behind a status come in an answer of their own. */
function withStatus(answer: EquipmentAnswer): EquipmentAnswer {
  const line = { text: [{ text: "Makes " }, { text: "Dazzled", link: { kind: "status", key: "Status_Dazzled", name: "Dazzled" } as const }] };
  return { ...answer, abilities: answer.abilities.map((one) => (one.ref.name === "Splash" ? { ...one, effects: [line] } : one)) };
}

describe("the equipment", () => {
  it("says in the panel what a status does, and in the row only its name", async () => {
    vi.stubGlobal("fetch", async (path: string) =>
      Response.json({ "/api/game/equipment": withStatus(inventedItems), "/api/game/statuses": statusWords }[path] ?? invented),
    );
    await openAt(`${tab}&open=Bottled%20Flash`);
    expect(section("What it does")).toContain("Makes Dazzled (+30% Critical, −20% Flames)");
    expect(button("Bottled Flash").closest("tr")).toHaveTextContent("Makes Dazzled");
    expect(button("Bottled Flash").closest("tr")).not.toHaveTextContent("Critical");
  });

  it("stands by type, the best first, and last what the chosen faction cannot get by itself", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(shown()).toEqual([
      "One-handed weapons 1 for Lamplighters only · most start with Silver Snuffer",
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
      "Pets 1 only a look, from your player profile; they cannot be sold Show them",
    ]);
    expect(screen.getByText("6 items, 1 pet")).toBeInTheDocument();
  });

  it("says before the table that items cannot be bought", async () => {
    await openAt(tab);
    expect(screen.getByText("Items cannot be bought, and a sold one is gone")).toBeInTheDocument();
  });

  it("leaves for a class what it can wear: its own weapons, and what is for every class", async () => {
    const router = await openAt(tab);
    await choose("Class", "Lamplighters");
    expect(router.state.location.search).toBe("?view=equipment&class=Lamplighter");
    expect(shown().slice(0, -1)).toEqual([
      "One-handed weapons 1 for Lamplighters only · most start with Silver Snuffer",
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
    expect(rowOf("Firefly")).toMatchObject({ "Where it can come from": "Profile", "Sells for": "Cannot be sold" });
    expect(router.state.location.search).toBe("?view=equipment&pets=shown");
    await click(button("Hide them"));
    expect(shown()).not.toContain("Firefly");
    await type("firef");
    expect(shown()).toContain("Firefly");
    expect(screen.getByText("0 of 6 items, 1 pet")).toBeInTheDocument();
  });

  it("says in the row what an item adds and does, where it can come from, and what it sells for", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(rowOf("Tin Coat")).toEqual({
      Defense: "+5",
      Strength: "",
      Patience: "",
      Wit: "",
      Warmth: "",
      Range: "",
      // It has no column of its own.
      "What it does": "+1 Move",
      "Where it can come from": "Curiosity Crate · Fortress, danger 2 · After battles and 3 more",
      "Sells for": "10 Dust",
    });
    // What has to be used stands there by its name, and only a consumable with all its words.
    expect(rowOf("Silver Snuffer")).toMatchObject({
      Strength: "+2",
      "What it does": "Active Blinding Glare grows with Patience, Wit ",
      "Where it can come from": "Curiosity Crate · Fortress, danger 1 or 2 · After battles and 2 more",
    });
    expect(rowOf("Bottled Flash")["What it does"]).toBe("Splash When thrown: Wets 3 Tiles");
    expect(rowOf("Fishing Rod")).toMatchObject({ Range: "3", "Sells for": "Not known" });
  });

  it("says once what all of a type do, and again where that heading does not stand", async () => {
    await openAt(`${tab}&faction=Faction_Lantern`);
    expect(rowOf("Eel Rod")["What it does"]).toBe("Steady Hand When waiting: Adds 1 Fish");
    expect(rowOf("Reed Rod")).toMatchObject({
      "What it does": "Counts as a light At night: ShinesActive Splash grows with Strength ",
      "Where it can come from": "Only from quests of Reed Folk",
    });
    await choose("Faction", "Reed Folk");
    expect(rowOf("Reed Rod")).toMatchObject({ "What it does": "Active Splash grows with Strength ", "Where it can come from": "Quest: Low Water" });
    await choose("Faction", "All factions");
    expect(rowOf("Reed Rod")["Where it can come from"]).toBe("Quest of the Reed Folk: Low Water");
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

  it("is found by what it does, and the row shows the right amount without the wrong one", async () => {
    await openAt(tab);
    await type("shield");
    expect(rowOf("Silver Snuffer")["What it does"]).toBe("Active Blinding Glare When looked at: Shield: 3 per Patience + 2 per Wit · Hats help");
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
    await click(button("How equipment works"));
    expect(screen.getByText("Hats are sold at a", { exact: false }).closest("section")).toHaveTextContent(
      "Selling itSell hats for Copper. A sold hat is gone.Hats are sold at a Lamp Post.The prices here are before the bonuses of your empire.",
    );
  });
});

describe("the inspector of an item", () => {
  it("compares it with what most heroes of its class start with", async () => {
    await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(inspector().getByText("Most Lamplighters start with it.")).toBeInTheDocument();
    expect(inspector().getByText(/One-handed weapon,/)).toHaveTextContent("Uncommon · One-handed weapon, for Lamplighters only");
    expect(section("Sells for")).toBe("50 Dust before the bonuses of your empire. You cannot buy it back.");
  });

  it("says what gives it for sure, after which answer of a quest, and for whom", async () => {
    await openAt(`${tab}&faction=Faction_Lantern&open=Tin Coat`);
    expect(section("Where it can come from")).toBe(
      "In a Curiosity named Crate · 5 items can come from it" +
        "In a Fortress of danger level 2 (Old Cellar) · 2 items can come from it" +
        // Two places of the answer with the same items.
        "After a battle with Lantern Guild, Marsh Choir, Rats or Owls · 2 items can come from it" +
        "4 heroes come with it" +
        "Quest: Dry Feet · if you answer Trust" +
        "Technology: Tailors · Era 2 · gives it" +
        "Quest: High Water · not in every version of it · only for the Reed Folk" +
        "The game's data does not say how likely each is.",
    );
    await click(inspector().getByRole("link", { name: "4 heroes" }));
    expect(screen.getByRole("table", { name: "Heroes" })).toBeInTheDocument();
  });

  it("names the hero who comes with it, and leads to the skill that makes it", async () => {
    const router = await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(section("Where it can come from")).toContain("Ember comes with it");
    expect(section("Where it can come from")).toContain("Hero skill: Lantern Swing · can give it");
    await click(inspector().getByRole("link", { name: "Lantern Swing" }));
    expect(router.state.location.search).toContain("view=skills");
  });

  it("leads to that hero, who has a way back, and an address alone has none", async () => {
    await openAt(`${tab}&open=Equipment_Snuffer`);
    const back = () => screen.queryByRole("button", { name: "← Back" });
    expect(back()).not.toBeInTheDocument();
    await click(inspector().getByRole("link", { name: "Ember" }));
    expect(screen.getByRole("complementary", { name: "Hero inspector" })).toBeInTheDocument();
    await click(back()!);
    expect(inspector().getByRole("heading", { level: 2, name: "Silver Snuffer" })).toBeInTheDocument();
  });

  it("prints the right amount first, and what the tooltip says below it", async () => {
    await openAt(`${tab}&open=Equipment_Snuffer`);
    expect(section("What it does")).toBe(
      "Blinding GlareActive once in a battle · up to 2 tiles away · grows with Patience, WitWhen looked at:" +
        "Shield: 3 per Patience + 2 per WitThe game's tooltip says: Takes 3 extra Copper per Patience · Takes 1 extra Copper per Wit" +
        "Hats helpThe game's tooltip says: Ignores hats" +
        "This amount comes from the game's own rules; not yet seen in play." +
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
