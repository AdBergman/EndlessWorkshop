import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { forgetAll } from "@/game/load";
import HeroesPage from "./HeroesPage";
import { invented } from "./invented";

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  vi.stubGlobal("fetch", async () => Response.json(invented));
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
const choose = (label: string, name: string) => act(async () => userEvent.selectOptions(screen.getByLabelText(label), name));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const box = () => screen.getByRole("searchbox");
/** An icon stands between two spaces. */
const wordsOf = (element: Element) => element.textContent?.replaceAll("  ", " ");
const linesOf = (table: string) => within(screen.getByRole("table", { name: table })).getAllByRole("row").slice(1);
/** Every line of the table: the heading of a group, or only the name of a hero. */
const shown = () => linesOf("Heroes").map((row) => wordsOf(row.querySelector("[data-opens]") ?? row));
const rowOf = (name: string) => {
  const row = button(name).closest("tr")!;
  return { name: wordsOf(within(row).getByRole("rowheader")), cells: within(row).getAllByRole("cell").map(wordsOf) };
};
const inspector = () => within(screen.getByRole("complementary", { name: "Hero inspector" }));
const section = (title: string) => wordsOf(inspector().getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

const notListed = "A few more heroes come only from quests. The game's files mark them as internal, so they are not listed.";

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
      notListed,
    ]);
    expect(screen.getByText("9 heroes, 4 of the Lantern Guild")).toBeInTheDocument();
  });

  it("stand under their own factions when none is chosen", async () => {
    await openAt("/heroes");
    expect(shown().filter((line) => / \d$/.test(line ?? ""))).toEqual(["Lantern Guild 3", "Reed Folk 3", "Mosslings 2", "Of no faction 1"]);
    expect(screen.getByText("9 heroes")).toBeInTheDocument();
  });

  it("say in the row how they come, and to whom", async () => {
    await openAt("/heroes?faction=Faction_Lantern");
    const names = ["Ember", "Amber", "Bulrush", "Loam", "Old Pike", "Rush"].map((name) => rowOf(name).name);
    expect(names).toEqual([
      "EmberYou start with it · Mercenary · Hero Draft",
      "AmberHero Draft",
      "BulrushReed Folk · Quest: A Gift",
      "LoamMosslings · Mercenary · Hero Draft with their Population",
      "Old PikeQuest: Afraid of the Dark",
      "RushReed Folk · Quests: Low Water, High Water",
    ]);
  });

  it("say what they are good for: the Council, a Haven, and what is more or less than usual", async () => {
    await openAt("/heroes");
    const [heroClass, council, traits, might, determination, intuition] = rowOf("Wick").cells;
    expect(heroClass).toBe("FisherTorchbearer");
    // A long list is cut short, and a loss has a real minus.
    expect(council).toBe("Seat Warmer +1 Pillow · +2 Blankets and 3 more");
    // The Haven stands first, also when another trait does so in the game's data.
    expect(traits).toBe("Haven: +2 Copper per Hero Level · +10% Stories on Hero");
    expect([might, determination, intuition]).toEqual(["6", "4", "2"]);
    // Bold is more than most heroes have, and what most have is only a number.
    const cells = within(button("Wick").closest("tr")!);
    expect([cells.getByText("6"), cells.getAllByText("4")[0], cells.getByText("2")].map((one) => one.tagName)).toEqual(["STRONG", "TD", "SPAN"]);
    // What an attribute gets from a trait stands in its number.
    expect(rowOf("Ember").cells[2]).toBe("");
  });

  it("are found by all that the row says, and the row shows what was found", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await type(box(), "slippers");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick", notListed]);
    expect(rowOf("Wick").cells[1]).toBe("Seat Warmer +1 Pillow · +2 Blankets · +4 Slippers and 2 more");
    expect(router.state.location.search).toBe("?faction=Faction_Lantern&q=slippers");
    await act(async () => userEvent.clear(box()));
    await type(box(), "seat fisher");
    expect(shown()).toContain("Wick");
    await act(async () => userEvent.clear(box()));
    // A comma compares. "fen" begins the name of one hero and is in no other.
    await type(box(), "wick, fen");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick", "For every faction 1", "Fenn", notListed]);
  });

  it("can be narrowed to those with the same effect", async () => {
    await openAt("/heroes");
    await type(box(), "copper");
    await click(button(/^Oil for All/));
    expect(button("Remove the filter Oil for All")).toBeInTheDocument();
    expect(shown()).toContain("Ember");
    expect(shown()).not.toContain("Wick");
  });

  it("filter by class, kind of Councilor and way, and say when the chosen faction has none", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await choose("Kind of Councilor", "Seat Warmer");
    expect(shown()).toEqual(["Lantern Guild 1", "Wick", notListed]);
    await choose("Class", "Lamplighter");
    expect(screen.getByText(/No Lamplighter is a Seat Warmer\./)).toBeInTheDocument();
    await click(button("Show every class"));
    // Its button is gone, and the keyboard is at the new count.
    expect(screen.getByText("1 of 9 heroes, 1 of the Lantern Guild")).toHaveFocus();
    expect(shown()).toContain("Wick");
    await click(button("Reset"));
    await choose("Way to get them", "Quest");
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
    expect(screen.getByText('No hero matches "wakes".')).toBeInTheDocument();
    await click(screen.getByRole("link", { name: "1 skill does." }));
    expect(router.state.location.search).toBe("?view=skills&faction=Faction_Lantern&q=wakes");
    expect(screen.getByRole("rowheader", { name: "Wide Swing" })).toBeInTheDocument();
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

  it("sort inside their groups", async () => {
    const router = await openAt("/heroes?faction=Faction_Lantern");
    await click(button(/^Strength/));
    await click(button(/^Strength/));
    expect(router.state.location.search).toContain("sort=-might");
    expect(shown().slice(0, 3)).toEqual(["Lantern Guild 4", "Ember", "Wick"]);
    await click(button(/^Hero/));
    expect(shown().slice(0, 5)).toEqual(["Lantern Guild 4", "Amber", "Bulrush", "Ember", "Wick"]);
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
        "Upkeep: 10 Dust more a turn at level 1, 4 more for each level.",
    );
    expect(rules).toContain("Seat of the Oil: 2");
    expect(rules).toContain("Seat of Dreams: Only the Owl Court can have this seat.");
    expect(rules).toContain("otherwise 15 Dust, and 25 more each time.");
    expect(rules).toContain(
      "Strength Damage: 1 to the lowest and 2 to the highest per StrengthThe game's tooltip says: Adds 2 lamps." +
        "This amount comes from the game's own rules; not yet seen in play.",
    );
    expect(rules).toContain("Warmth Adds 8 blankets.");
    expect(rules).toContain("A Hero needs level 7 to build a Haven.");
  });

  it("say no price for a level when not every level costs the same more", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ ...invented, hirePrices: [[10, 14, 20]] }));
    await openAt("/heroes");
    expect(screen.getByText(/Dust if you have hired none/)).toHaveTextContent("10 Dust if you have hired none, before discounts. Upkeep");
  });
});

describe("the inspector of a hero", () => {
  it("is closed until a name is pressed, and Back closes it again", async () => {
    const router = await openAt("/heroes");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    await click(button("Ember"));
    expect(router.state.location.search).toBe("?open=Hero_Ember");
    expect(inspector().getByRole("heading", { name: "Ember" })).toBeInTheDocument();
    await act(async () => router.navigate(-1));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("is reached with the keys, also across the groups", async () => {
    await openAt("/heroes?faction=Faction_Lantern");
    act(() => button("Bulrush").focus());
    await act(async () => userEvent.keyboard("{ArrowDown}{Enter}"));
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(inspector().getByRole("heading", { name: "Fenn" })).toHaveFocus();
    await act(async () => userEvent.keyboard("{Escape}{ArrowUp}"));
    expect(button("Bulrush")).toHaveFocus();
  });

  it("says the numbers with the gear, and those without it where they differ", async () => {
    await openAt("/heroes?open=Hero_Ember");
    const number = (name: string) => wordsOf(inspector().getByText(name, { selector: "dt" }).nextElementSibling!);
    expect(["Health", "Damage", "Defense", "Critical", "Range", "Move", "Strength", "Patience"].map(number)).toEqual([
      "120+8 a level",
      "12–18+1 a level10–14 without gear",
      "100 without gear",
      "5%",
      "3",
      "3",
      "64 without gear",
      "5",
    ]);
    expect(inspector().getByText(/^Level 1/)).toHaveTextContent("Level 1, wearing Silver Snuffer");
  });

  it("says when the game's file has far less Damage than for every other hero", async () => {
    await openAt("/heroes?open=Rush");
    expect(inspector().getByText(/^Without gear/)).toHaveTextContent(
      "Without gear the Damage is 2–5 in the game's file, every other Hero's 7–21. Not yet seen in play.",
    );
    await click(button("Ember"));
    expect(inspector().queryByText(/^Without gear/)).not.toBeInTheDocument();
  });

  it("says of its traits only what is true for them", async () => {
    await openAt("/heroes?open=Hero_Ember&class=Fisher");
    expect(inspector().getByText("Outside the current filters")).toBeInTheDocument();
    expect(section("Traits")).toBe("Drowsy+1 WarmthAttributes, Health and Damage above already count them.");
    await click(button("Wick"));
    expect(inspector().queryByText("Outside the current filters")).not.toBeInTheDocument();
    expect(section("Traits")).toBe(
      "Reader+10% Stories on HeroWarm Home+2 Copper per Hero Level on HavenA Hero needs level 7 to build a Haven.",
    );
  });

  it("says the price with the Upkeep, and for whom a way is", async () => {
    await openAt("/heroes?open=Hero_Ember");
    const ways = section("How to get it");
    expect(ways).toContain("Mercenary · 10 Dust at level 1 if you have hired none, and 10 Dust more Upkeep each turn");
    expect(ways).toContain("Hero Draft · for the Lantern Guild, and where their Population lives");
    expect(ways).toContain("only for Lantern Guild");
  });

  it("prints the right amount first where the tooltip of the game has a wrong one", async () => {
    await openAt("/heroes?open=Hero_Ember");
    expect(section("Abilities")).toBe(
      "Blinding GlareWhen looked at:" +
        "Shield: 3 per Patience + 2 per WitThe game's tooltip says: Takes 3 extra Copper per Patience · Takes 1 extra Copper per Wit" +
        "Hats helpThe game's tooltip says: Ignores hats" +
        "This amount comes from the game's own rules; not yet seen in play.",
    );
    expect(section("Every Torchbearer unit")).toBe("When it burns:Adds 3 Flames+2 Copper per Turn");
  });

  it("says when a hero of an old link is gone", async () => {
    await openAt("/heroes?open=Hero_Gone");
    expect(screen.getByText("This hero is not in the current game data.")).toBeInTheDocument();
  });
});
