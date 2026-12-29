import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import type { ThingAnswer } from "@/game/codexTypes";
import { phone } from "@/parts/useMedia";
import HeroesPage from "./HeroesPage";
import { invented } from "./invented";
import { inventedItems } from "./inventedItems";

// The page loads them once its list stands.
beforeAll(() => Promise.all([import("./HeroDetails"), import("./ItemDetails")]));

/** What the server says of a thing by its key, or how it fails. It knows no other keys. */
let entries: Record<string, ThingAnswer | number>;
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  // As for a reader who has left them open.
  localStorage.setItem("filtersOpen", "true");
  entries = {};
  vi.stubGlobal("fetch", async (path: string) => {
    const key = /^\/api\/game\/things\/([^/]+)$/.exec(path)?.[1];
    if (!key) return Response.json({ "/api/game/equipment": inventedItems, "/api/game/units": units }[path] ?? invented);
    const entry = entries[key] ?? 404;
    return typeof entry === "number" ? new Response("", { status: entry }) : Response.json(entry);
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
const type = (target: Element, text: string) => act(async () => userEvent.type(target, text));
/** One of the filters at the left. */
const choose = (title: string, name: string) =>
  click(within(screen.getByRole("group", { name: title })).getByRole("button", { name: new RegExp(`^${name}`) }));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const box = () => screen.getByRole("searchbox");
/** An icon stands between two spaces. */
const wordsOf = (element: Element) => element.textContent?.replace(/\s+/g, " ").trim();
const linesOf = (table: string) => within(screen.getByRole("table", { name: table })).getAllByRole("row").slice(1);
/** Every line of the table: the heading of a group, or only the name of a hero. */
const shown = () => linesOf("Heroes").map((row) => wordsOf(row.querySelector("[data-opens]") ?? row)?.replace(aboutBold, ""));
/** Stands in the first line, whatever that is. */
const aboutBold = "Attributes: 4 is usual, bold more, grey less";
const rowOf = (name: string) => {
  const row = button(name).closest("tr")!;
  return { name: wordsOf(within(row).getByRole("rowheader")), cells: within(row).getAllByRole("cell").map(wordsOf) };
};
const details = () => within(screen.getByRole("region", { name: "Hero details" }));
const fact = (title: string) => wordsOf(details().getByText(title, { selector: "dt" }).nextElementSibling!);
/** What it brings, one of the list in the middle. */
const brings = (title: string) => wordsOf(details().getByRole("heading", { name: title }).closest("li")!);

describe("the heroes", () => {
  it("stand in groups by how the chosen faction gets them, the starting hero first", async () => {
    await openAt("/heroes?faction=Faction_Lantern");
    expect(shown()).toEqual([
      "Lantern Guild 4",
      "Ember",
      "Wick",
      "Amber",
      "Bulrush",
      "For every faction 3",
      "Fenn",
      "Loam",
      "Old Pike",
      "Once their Population lives in your empire 1 a Hero Draft can offer them then",
      "Sedge",
      "Only from a quest of another faction 1 a dismissed Hero can be hired by others as a Mercenary",
      "Rush",
    ]);
    expect(screen.getByText("9 heroes")).toBeInTheDocument();
    expect(wordsOf(linesOf("Heroes")[0])).toBe(`Lantern Guild 4${aboutBold}`);
    expect(button("Remove the filter Lantern Guild first")).toBeInTheDocument();
    // It takes nobody away.
    expect(button("Filters")).toBeInTheDocument();
  });

  it("stand under their own factions when none is chosen", async () => {
    await openAt("/heroes");
    expect(shown().filter((line) => / \d$/.test(line ?? ""))).toEqual(["Lantern Guild 3", "Reed Folk 3", "Minor factions 2", "Of no faction 1"]);
    expect(screen.getByText("9 heroes")).toBeInTheDocument();
  });

  it("say in the row how they come, and whose they are where the heading does not", async () => {
    await openAt("/heroes?faction=Faction_Lantern");
    const names = ["Ember", "Bulrush", "Loam", "Old Pike", "Rush"].map((name) => [rowOf(name).name, rowOf(name).cells.at(-1)]);
    expect(names).toEqual([
      ["Ember", "Starting Hero, Mercenary, Hero Draft"],
      ["Bulrush Reed Folk", "Quest: A Gift"],
      ["Loam Mosslings", "Mercenary, Hero Draft with their Population"],
      ["Old PikeNo faction", "Quest: Afraid of the Dark"],
      ["Rush Reed Folk", "Quests: Low Water, High Water"],
    ]);
  });

  it("say what they are good for: the Council, a Haven, and what is more or less than usual", async () => {
    await openAt("/heroes");
    const [heroClass, might, determination, intuition, , council, traits] = rowOf("Wick").cells;
    expect(heroClass).toBe("Fisher Torchbearer");
    // A long list is cut short, and a loss has a real minus.
    expect(council).toBe("Seat Warmer: +1 Pillow+2 Blanketsand 4 more");
    // The Haven stands first, also when another trait does so in the game's data.
    expect(traits).toBe("Haven: +2 Copper per Hero Level+10% Stories on Hero");
    expect([might, determination, intuition]).toEqual(["6", "4", "2"]);
    // Bold is more than most heroes have, and what most have is only a number.
    const cells = within(button("Wick").closest("tr")!);
    expect([cells.getByText("6"), cells.getAllByText("4")[0], cells.getByText("2")].map((one) => one.tagName)).toEqual(["STRONG", "TD", "SPAN"]);
    // What an attribute gets from a trait stands in its number. What the trait takes does not.
    expect(rowOf("Ember").cells[6]).toBe("Haven: +2 Copper per Hero LevelThis Hero is Drowsy and cannot have a Pillow.");
  });

  it("are found by all that the row says, and the row shows what was found", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await type(box(), "slippers");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick"]);
    expect(rowOf("Wick").cells[5]).toBe("Seat Warmer: +1 Pillow+2 Blankets+4 Slippersand 3 more");
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&q=slippers");
    await act(async () => userEvent.clear(box()));
    await type(box(), "seat fisher");
    expect(shown()).toContain("Wick");
    await act(async () => userEvent.clear(box()));
    // A comma compares. "fen" begins the name of one hero and is in no other.
    await type(box(), "wick, fen");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick", "For every faction 1", "Fenn"]);
  });

  it("can be narrowed to those with the same effect", async () => {
    await openAt("/heroes");
    await type(box(), "copper");
    await click(button(/^Oil for All/));
    expect(button("Remove the filter Oil for All")).toBeInTheDocument();
    expect(shown()).toContain("Ember");
    expect(shown()).not.toContain("Wick");
  });

  it("can be asked for what a player is short of, and mark the line that gives it", async () => {
    const router = await openAt("/heroes");
    // One line of a Hero can be worth more than a larger number of another, and one learns why where one chooses.
    expect(screen.getByRole("group", { name: "Yield" })).toHaveTextContent(/^YieldOn Districts, Cities or Units: for each one/);
    await choose("Yield", "Science");
    expect(router.state.location.search).toBe("?helps=science");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick"]);
    // Also in a long list, and in no other line. Naps and Dreams are one line, and what is left out is counted that way too.
    expect(rowOf("Wick").cells[5]).toBe("Seat Warmer: +1 Pillow+2 Blankets+2 Naps, Dreamsand 3 more");
    const marked = () => [...button("Wick").closest("tr")!.querySelectorAll("[class*=helps]")].map(wordsOf);
    expect(marked()).toEqual(["+2 Naps, Dreams"]);
    // A Haven helps too.
    await choose("Yield", "Dust");
    expect(marked()).toEqual(["Haven: +2 Copper per Hero Level"]);
    await choose("Yield", "Dust");
    expect(screen.getByText("9 heroes")).toBeInTheDocument();
    // Nobody helps with that, and it says so before it is pressed.
    expect(button("Influence 0")).toBeDisabled();
  });

  it("can be asked where they help: a Haven is no use to who looks for a councilor", async () => {
    const router = await openAt("/heroes?helps=dust");
    expect(shown()).toContain("Wick");
    expect(button("Battle trait 0")).toBeDisabled();
    await choose("Place", "Haven");
    expect(router.state.location.search).toBe("?helps=dust&where=haven");
    expect(shown()).toContain("Wick");
    await choose("Place", "Council");
    expect(shown()).not.toContain("Wick");
  });

  it("have a battle trait unless they only learn faster", async () => {
    const stories = (icon: string) => [{ text: [{ text: "+10% " }, { text: " Stories on Hero", icon }] }];
    const drowsy = { ref: { kind: "trait" as const, key: "HeroTrait_Drowsy", name: "Drowsy" }, effects: stories("Health"), counted: false };
    const reader = invented.traits.at(-1)!;
    vi.stubGlobal("fetch", async () => Response.json({ ...invented, traits: [drowsy, { ...reader, effects: stories("Experience") }] }));
    await openAt("/heroes?where=battle");

    expect(shown()).toContain("Ember");
    expect(shown()).not.toContain("Wick");
  });

  it("that only save what a player is short of count too, stand last and look less loud", async () => {
    await openAt("/heroes?faction=Faction_Lantern&helps=food");
    // Without the filter Ember, with whom the Guild starts, stands first.
    expect(shown().slice(0, 5)).toEqual(["Lantern Guild 4", "Wick", "Ember", "Amber", "Bulrush"]);
    const marked = (name: string) => [...button(name).closest("tr")!.querySelectorAll("[class*=helps]")].map(wordsOf);
    expect(marked("Wick")).toEqual(["+3 Soup"]);
    expect(marked("Ember")).toEqual([]);
  });

  it("filter by class, kind of Councilor and way, and say when the chosen faction has none", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await choose("Councilor", "Seat Warmer");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick"]);
    // Such a class can only come from an address.
    expect(button("Lamplighter 0")).toBeDisabled();
    await act(async () => router.navigate("/heroes?faction=Faction_Lantern&council=Seat+Warmer&class=Lamplighter"));
    expect(screen.getByText(/No Lamplighter is a Seat Warmer\./)).toBeInTheDocument();
    await click(button("Show every class"));
    // Its button is gone, and the keyboard is at the new count.
    expect(screen.getByText("1 of 9 heroes")).toHaveFocus();
    expect(shown()).toContain("Wick");
    await click(button("Take all filters off"));
    await choose("Source", "Quest");
    await choose("Faction", "Reed Folk");
    expect(router.state.location.search).toBe("?way=quest&faction=Faction_Reed");
    expect(shown().slice(0, 4)).toEqual(["Reed Folk 2", "Bulrush", "Rush", "For every faction 1"]);
  });

  it("say when only the skills have what is searched, and how many", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    expect(screen.getByRole("link", { name: "Skills" })).toBeInTheDocument();
    await type(box(), "wakes");
    expect(screen.getByRole("link", { name: "Heroes (0)" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Skills (1)" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Equipment (0)" })).toBeInTheDocument();
    expect(screen.getByText("Nothing found for “wakes”.")).toBeInTheDocument();
    await click(screen.getByRole("link", { name: "1 skill matches" }));
    expect(router.state.location.search).toBe("?view=skills&faction=Faction_Lantern&q=wakes");
    expect(screen.getByRole("rowheader", { name: "Wide Swing" })).toBeInTheDocument();
  });

  it("are counted on their tab with every filter, as in the list", async () => {
    await openAt("/heroes?q=amber&helps=science");
    expect(shown()).not.toContain("Amber");
    expect(screen.getByRole("link", { name: "Heroes (0)" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /hero does|heroes do/ })).not.toBeInTheDocument();
    await choose("Yield", "Science");
    expect(screen.getByRole("link", { name: "Heroes (1)" })).toBeInTheDocument();
  });

  it("say what they have in common also when the search finds none of them", async () => {
    await openAt("/heroes");
    await type(box(), "copper");
    await click(button(/^Oil for All/));
    await act(async () => userEvent.clear(box()));
    await type(box(), "wick");
    expect(shown()).not.toContain("Wick");
    expect(button("Remove the filter Oil for All")).toBeInTheDocument();
  });

  it("keep the faction and the words when the filters go", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern&way=quest&q=amber");
    await click(button("Without filters"));
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&q=amber");
    expect(shown()).toContain("Amber");
  });

  it("keep the group of the chosen faction when a filter empties it", async () => {
    await openAt("/heroes?faction=Faction_Reed&council=Seat+Warmer");
    expect(shown().slice(0, 2)).toEqual(["Reed Folk 0 no Seat Warmer among them", "For every faction 1"]);
  });

  it("sort inside the groups of a faction, and without one all together", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await click(button(/^Strength/));
    expect(router.state.location.search).toContain("sort=-might");
    expect(shown().slice(0, 3)).toEqual(["Lantern Guild 4", "Ember", "Wick"]);
    await choose("Faction", "Lantern Guild");
    await click(button("Hero"));
    expect(shown().slice(0, 3)).toEqual(["Amber", "Bulrush", "Ember"]);
    expect(rowOf("Bulrush").name).toBe("Bulrush Reed Folk");
    expect(screen.getAllByText("bold")).toHaveLength(1);
    await click(button("By faction"));
    expect(shown()[0]).toBe("Lantern Guild 3");
  });

  it("can be sorted by an attribute on a phone, where the head of the table does not name it", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === phone, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const router = await openAt("/heroes");
    await choose("Order", "Strength");
    expect(router.state.location.search).toContain("sort=-might");
    expect(button("Remove the filter Highest Strength")).toBeInTheDocument();
  });

  it("come with the rules that hold for all, and never a price without the Upkeep", async () => {
    await openAt("/heroes");
    expect(screen.queryByText("Mercenaries")).not.toBeVisible();
    await click(button("How Heroes work"));
    expect(screen.getByText("Mercenaries")).toBeVisible();
    const rules = wordsOf(document.getElementById(button("How Heroes work").getAttribute("aria-controls")!)!);
    expect(rules).toContain("Twin Mirror (Era 3): 5 Heroes, level 2–4");
    expect(rules).toContain("First Light: 2 Heroes, level 8. Be the first to light 12 Beacons.");
    expect(rules).toContain(
      "10 Dust if you have hired none, 40 after one, plus 4 for each level above 1, before discounts. " +
        "Upkeep: 10 Dust more each turn at level 1, 4 more for each level.",
    );
    expect(rules).toContain("Seat of the Oil: 2");
    expect(rules).toContain("Seat of Dreams: Only the Owl Court can have this seat.");
    expect(rules).toContain("Otherwise they cost 15 Dust, and 25 more each time.");
    expect(rules).toContain(
      "Strength Damage: 1 to the lowest and 2 to the highest per Strength",
    );
    expect(rules).toContain("Warmth Adds 8 blankets.");
    expect(rules).toContain("A Hero needs level 7 to build a Haven.");
    expect(rules).toContain("Lamplighter Stands in front, so that others see.");
  });

  it("say no price for a level when not every level costs the same more", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ ...invented, hirePrices: [[10, 14, 20]] }));
    await openAt("/heroes");
    expect(screen.getByText(/Dust if you have hired none/)).toHaveTextContent("10 Dust if you have hired none, before discounts. Upkeep");
  });
});

describe("the details of a hero", () => {
  it("is closed until a name is pressed, and Back closes it again", async () => {
    const router = await openAt("/heroes");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    await click(button("Ember"));
    expect(router.state.location.search).toBe("?open=Hero_Ember");
    expect(button("Ember")).toHaveAttribute("aria-expanded", "true");
    // Its name, its class and its faction stand in the row above. Only a screen reader hears the name again.
    expect(details().getByRole("heading", { name: "Ember" })).toHaveClass("heard");
    await act(async () => router.navigate(-1));
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
  });

  it("is reached with the keys, also across the groups", async () => {
    await openAt("/heroes?faction=Faction_Lantern");
    act(() => button("Bulrush").focus());
    await act(async () => userEvent.keyboard("{ArrowDown}{Enter}"));
    expect(button("Fenn")).toHaveAttribute("aria-expanded", "true");
    await act(async () => userEvent.keyboard("{ArrowUp}"));
    expect(button("Bulrush")).toHaveFocus();
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
  });

  it("says the numbers with the gear, and those without it where they differ", async () => {
    await openAt("/heroes?open=Hero_Ember");
    const number = (name: string) => wordsOf(details().getByText(name, { selector: "dt" }).closest("div")!);
    expect(["Health", "Damage", "Defense", "Critical", "Range", "Move", "Strength"].map(number)).toEqual([
      "Health120+8 per level",
      "Damage12–18+1 per level, 10–14 without gear",
      "Defense100 without gear",
      "Critical5%",
      "Range3",
      "Move3",
      "Strength64 without gear",
    ]);
    // Its gear changes nothing about the other one, and the row has it.
    expect(details().queryByText("Patience")).not.toBeInTheDocument();
    expect(fact("Gear")).toBe("Silver Snuffer");
    // It fights as the units of its class do.
    expect(fact("Good against")).toBe("Torchbearer and Heroes9% more Damage to them16% less with an enemy beside it");
    expect(brings("Every Torchbearer Unit")).toBe(
      "Every Torchbearer Unit When attacking after moving at least 4 Tiles:Long Stride removes the Retaliation of the target",
    );
    expect(fact("Weak against")).toBe("Torchbearer9% more Damage from them Torchbearer9% more Damage from them to every Hero");
  });

  it("says when the game's file has far less Damage than for every other hero", async () => {
    await openAt("/heroes?open=Rush");
    expect(details().getByText(/^Without gear/)).toHaveTextContent(
      "Without gear the Damage is 2–5, every other Hero's 7–21.",
    );
    await click(button("Ember"));
    expect(details().queryByText(/^Without gear/)).not.toBeInTheDocument();
  });

  it("says what it gives to the Council only where the row has no room for all of it", async () => {
    await openAt("/heroes?open=Hero_Ember");
    expect(fact("Council")).toBe("Oil for All, works in any seat");
    await click(button("Wick"));
    expect(rowOf("Wick").cells[5]).toContain("more");
    expect(brings("Long Naps")).toContain("+4 Slippers");
    expect(details().queryByText("Council", { selector: "dt" })).not.toBeInTheDocument();
  });

  it("says of its traits only what is true for them", async () => {
    await openAt("/heroes?open=Hero_Ember&class=Fisher");
    // No row above says whose hero it is.
    expect(details().getByRole("heading", { name: "Ember" })).toBeInTheDocument();
    expect(details().getByText("Outside the current filters")).toBeInTheDocument();
    expect([fact("Class"), fact("Faction")]).toEqual(["Lamplighter, Torchbearer", "Lantern Guild"]);
    expect(brings("Drowsy")).toBe("Drowsy Trait+1 WarmthThis Hero is Drowsy and cannot have a Pillow.");
    expect(brings("Warm Home")).toBe("Warm Home Trait+2 Copper per Hero Level on HavenA Hero needs level 7 to build a Haven.");
    expect(details().getByText("Traits included: Drowsy.")).toBeInTheDocument();
    await click(button("Wick"));
    expect(details().queryByText("Outside the current filters")).not.toBeInTheDocument();
    expect(details().queryByText(/^Traits included/)).not.toBeInTheDocument();
  });

  it("says the price with the Upkeep, and for whom a way is", async () => {
    await openAt("/heroes?open=Hero_Ember");
    const ways = fact("Source");
    expect(ways).toContain("Mercenary10 Dust at level 1 if you have hired none, and 10 Dust more Upkeep each turn");
    expect(ways).toContain("Hero DraftFor the Lantern Guild, and where their Population lives");
    expect(ways).toContain("only for the Lantern Guild");
  });

  it("prints the right amount first where the tooltip of the game has a wrong one", async () => {
    await openAt("/heroes?open=Hero_Ember");
    expect(brings("Blinding Glare")).toBe(
      "Blinding Glare AbilityWhen looked at:" +
        "Shield: 3 per Patience + 2 per WitHats help" +
        "By the game's rules this never happens:Can stare again",
    );
  });
});

describe("an old address", () => {
  it("says so when it leads to nothing", async () => {
    await openAt("/heroes?open=Hero_Gone");
    expect(details().getByText("Entry not found. Check the address, or search.")).toBeInTheDocument();
  });

  it("does not call a hero gone when the answer did not come", async () => {
    entries.Hero_Gone = 503;
    await openAt("/heroes?open=Hero_Gone");
    expect(details().getByRole("alert")).toHaveTextContent("The entry could not be loaded. Try again");
  });

  it("says why a hero of the game is in no list", async () => {
    const ref = { kind: "hero", key: "Hero_Elder", name: "Elder Lamp" } as const;
    entries.Hero_Elder = { ref, page: ref, faction: { kind: "minorFaction", key: "Mosslings", name: "Mosslings" }, lore: [{ text: "Older than oil." }] };
    await openAt("/heroes?open=Hero_Elder");
    expect(details().getByRole("heading", { level: 2, name: "Elder Lamp" })).toBeInTheDocument();
    expect(details().getByRole("link", { name: "Mosslings" })).toBeInTheDocument();
    expect(details().getByText("Older than oil.")).toBeInTheDocument();
    expect(details().getByText("The game's data does not say how to get this Hero, so the list does not have it.")).toBeInTheDocument();
  });

  it.each(["/heroes?open=Skill_Lost", "/heroes?view=skills&open=Skill_Lost"])("says that no listed hero learns a skill: %s", async (address) => {
    const ref = { kind: "heroSkill", key: "Skill_Lost", name: "Lost Art" } as const;
    entries.Skill_Lost = { ref, page: ref };
    const router = await openAt(address);
    expect(router.state.location.search).toBe("?open=Skill_Lost");
    expect(details().getByRole("heading", { level: 2, name: "Lost Art" })).toBeInTheDocument();
    expect(details().getByText("No Hero in the list can learn it.")).toBeInTheDocument();
  });

  it.each(["/heroes?open=Equipment_Snuffer", "/heroes?view=skills&open=Equipment_Snuffer"])("opens an item in its list: %s", async (address) => {
    const ref = { kind: "equipment", key: "Equipment_Snuffer", name: "Silver Snuffer" } as const;
    entries.Equipment_Snuffer = { ref, page: ref };
    const router = await openAt(address);
    expect(new URLSearchParams(router.state.location.search).get("view")).toBe("equipment");
    expect(button("Silver Snuffer")).toHaveAttribute("aria-expanded", "true");
  });
});
