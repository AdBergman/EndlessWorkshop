import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { statusWords } from "@/game/answers/statusWords";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import HeroesPage from "./HeroesPage";
import { invented } from "./invented";
import { inventedItems } from "./inventedItems";

// The page loads them once its list stands.
beforeAll(() => Promise.all([import("./HeroDetails"), import("./ItemDetails")]));

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  // As for a reader who has left them open.
  localStorage.setItem("filtersOpen", "true");
  const answers: Record<string, unknown> = { "/api/game/equipment": inventedItems, "/api/game/units": units };
  vi.stubGlobal("fetch", async (path: string) => Response.json(answers[path] ?? invented));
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
const option = (title: string, name: string) =>
  within(screen.getByRole("group", { name: title })).getByRole("button", { name: new RegExp(`^${name}`) });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const addressOf = (router: Awaited<ReturnType<typeof openAt>>) => router.state.location.pathname + router.state.location.search;
const wordsOf = (element: Element) => element.textContent?.replaceAll("  ", " ").trim();
const card = (name: string) => screen.getByRole("heading", { level: 4, name }).closest("article")!;
/** What a column of the tree has: its parts, and the skills under them. */
const column = (name: string | RegExp) =>
  within(screen.getByRole("region", { name }))
    .getAllByRole("heading")
    .slice(1)
    .map(wordsOf);
/** The skills of the table with the last cell, who can learn them. */
const learners = () =>
  within(screen.getByRole("table", { name: "Skills" }))
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0)
    .map((row) => [wordsOf(within(row).getByRole("rowheader")), wordsOf(within(row).getAllByRole("cell").at(-1)!)]);

const tree = "/heroes?view=skills&faction=Faction_Lantern&class=Fisher";

describe("the skills of one class of one faction", () => {
  it("stand by the level that opens them, their own first", async () => {
    await openAt(tree);
    expect(column("From the start")).toEqual(["Every Fisher, Lantern Guild", "Lantern Swing", "Every Fisher", "Idle Hum"]);
    expect(column(/^From level 4/)).toEqual(["Only Lantern Guild Fishers", "Spark", "Every Fisher", "Wide Swing"]);
    expect(screen.getByText(/^The tree of/)).toHaveTextContent("The tree of Wick and Amber");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("4 skills for Lantern Guild Fishers");
  });

  it("say when and how far they are used, and what they do", async () => {
    await openAt(tree);
    expect(wordsOf(card("Lantern Swing"))).toBe(
      "Lantern SwingActive, once in a battle; around the Hero, up to 1 tile away" +
        "When swinging:Gives Flames to everybody near: 2 per Patience + 1 per WitWorks once per Night" +
        "Wide Swing takes its place at level 4",
    );
    expect(wordsOf(card("Wide Swing"))).toBe(
      "Wide SwingActive, twice in a battle; as far as its own attack; hits 3 tilesReaches everybodyWakes everybodyNeeds Lantern Swing",
    );
  });

  it("say behind the name of a status what it does", async () => {
    const effects = [{ text: [{ text: "Makes " }, { text: "Dazzled", link: { kind: "status", key: "Status_Dazzled", name: "Dazzled" } }] }];
    const skills = invented.skills.map((skill) => (skill.ref.key === "Skill_Swing" ? { ...skill, effects } : skill));
    vi.stubGlobal("fetch", async (path: string) => Response.json(path === "/api/game/statuses" ? statusWords : { ...invented, skills }));
    await openAt(tree);
    expect(card("Lantern Swing")).toHaveTextContent("Makes Dazzled (+30% Critical, −20% Flames)");
  });

  it("lead to each other, also to one that the search hides, and Back leads back", async () => {
    const router = await openAt(tree);
    await click(within(card("Wide Swing")).getByRole("button", { name: "Lantern Swing" }));
    expect(addressOf(router)).toBe(`${tree}&open=Skill_Swing`);
    expect(card("Lantern Swing")).toHaveFocus();
    expect(card("Lantern Swing")).toHaveAttribute("aria-current", "true");
    await act(async () => router.navigate(-1));
    expect(addressOf(router)).toBe(tree);
    await type("wakes");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await click(button("Lantern Swing"));
    expect(card("Lantern Swing")).toHaveFocus();
    expect(screen.getByRole("searchbox")).toHaveValue("");
    // The open skill leaves the page and comes back, and the keyboard stays where somebody types.
    await type("wakes");
    await act(async () => userEvent.clear(screen.getByRole("searchbox")));
    expect(card("Lantern Swing")).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it.each([
    ["in the tree", tree, ["Lantern Swing", "Idle Hum", "Spark", "Wide Swing"]],
    ["in the table", "/heroes?view=skills&class=Fisher", ["Idle Hum", "Lantern Swing", "Spark", "Wide Swing"]],
  ])("are gone through with the keys, %s", async (_, address, names) => {
    await openAt(address);
    const isAt = (name: string) => expect(document.activeElement).toHaveTextContent(new RegExp(`^${name}`));
    const press = (keys: string) => act(async () => userEvent.keyboard(keys));
    for (let tabs = 0; tabs < 40 && !document.activeElement?.matches("article, tbody th *"); tabs++) await press("{Tab}");
    isAt(names[0]);
    for (const name of names.slice(1)) {
      await press("{ArrowDown}");
      isAt(name);
    }
    await press("{ArrowUp}");
    isAt(names.at(-2)!);
  });

  it("come with the numbers of the hero from whom a reader comes", async () => {
    const router = await openAt("/heroes?open=Wick");
    await click(screen.getByRole("link", { name: "Spark" }));
    expect(addressOf(router)).toBe("/heroes?view=skills&faction=Faction_Lantern&class=Fisher&hero=Wick&open=Skill_Spark");
    expect(screen.getByText(/^at level 1:/)).toHaveTextContent("Wick at level 1: Strength 6, Patience 4, Wit 2, Warmth 4");
    expect(card("Spark")).toHaveFocus();
    await click(screen.getByRole("link", { name: "Amber" }));
    expect(button("Amber")).toHaveAttribute("aria-expanded", "true");
  });

  it("are searched here first, and then among all", async () => {
    const router = await openAt("/heroes?view=skills&faction=Faction_Lantern&class=Lamplighter");
    await type("spark");
    expect(screen.getByRole("status")).toHaveTextContent("spark: not for Lantern Guild Lamplighters, shown from all skills");
    expect(learners()).toEqual([["Spark", "Lantern Guild Fishers"]]);
    await act(async () => userEvent.clear(screen.getByRole("searchbox")));
    // "2 per Patience" is here, "Lights a pipe" is not.
    await type("p");
    expect(screen.getAllByRole("article").map((one) => one.id)).toEqual(["Skill_Swing"]);
    await click(button("Show the 1 outside these filters"));
    expect(addressOf(router)).toBe("/heroes?view=skills&q=p");
    expect(screen.getByText("2 of 5 skills")).toHaveFocus();
    expect(learners().map(([name]) => name)).toEqual(["Lantern Swing", "Spark"]);
  });
});

describe("the skills of several classes", () => {
  it("say who can learn them", async () => {
    await openAt("/heroes?view=skills");
    expect(learners()).toEqual([
      ["Idle Hum", "Every Fisher"],
      ["Lantern Swing", "Every Fisher, Lantern Guild"],
      ["Spark", "Lantern Guild Fishers"],
      ["Wide Swing", "Every Fisher"],
      ["Nod", "Every hero"],
    ]);
  });

  it("say all there is of a skill, so that no row has to be opened", async () => {
    const effects = [{ text: [{ text: "Makes " }, { text: "Dazzled", link: { kind: "status", key: "Status_Dazzled", name: "Dazzled" } }] }];
    const skills = invented.skills.map((skill) => (skill.ref.key === "Skill_Swing" ? { ...skill, effects } : skill));
    vi.stubGlobal("fetch", async (path: string) => Response.json(path === "/api/game/statuses" ? statusWords : { ...invented, skills }));
    await openAt("/heroes?view=skills");
    const row = screen.getByRole("row", { name: /^Lantern Swing/ });
    expect(row).toHaveTextContent("Makes Dazzled (+30% Critical, −20% Flames)");
    expect(within(row).getAllByRole("cell")[1]).toHaveTextContent("Active, once in a battleAround the Hero, up to 1 tile away");
    expect(within(row).queryByRole("button", { name: "Lantern Swing" })).toBeNull();
  });

  it("are one list by name, by level or by who can learn them, and come back under their levels", async () => {
    const router = await openAt("/heroes?view=skills");
    const names = () => learners().map(([name]) => name);
    await click(button("Skill"));
    expect(names()).toEqual(["Idle Hum", "Lantern Swing", "Nod", "Spark", "Wide Swing"]);
    expect(screen.queryByRole("rowheader", { name: /^From level 4/ })).toBeNull();
    expect(screen.getByRole("row", { name: /^Spark/ })).toHaveTextContent("From level 4");
    await click(button("Who can learn it"));
    expect(names()).toEqual(["Idle Hum", "Wide Swing", "Lantern Swing", "Nod", "Spark"]);
    await click(button("Level"));
    await click(button("Level"));
    expect(names()[0]).toBe("Nod");
    await click(button("By level"));
    expect(addressOf(router)).toBe("/heroes?view=skills");
    expect(screen.getByRole("rowheader", { name: /^From level 4/ })).toBeInTheDocument();
  });

  it("lead to the tree of whoever can learn them, and every tree is one choice away", async () => {
    const router = await openAt("/heroes?view=skills");
    await click(screen.getByRole("link", { name: "Lantern Guild Fishers" }));
    expect(addressOf(router)).toBe(tree);
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Skill tree"), "Lantern Guild Lamplighters"));
    expect(addressOf(router)).toBe("/heroes?view=skills&faction=Faction_Lantern&class=Lamplighter");
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Skill tree"), "Every skill"));
    expect(addressOf(router)).toBe("/heroes?view=skills");
  });

  it("become a tree with a faction and a class, and say when a faction has no such class", async () => {
    const router = await openAt("/heroes?view=skills&class=Lamplighter");
    // Nobody there is one, and it says so before it is pressed.
    expect(option("Faction", "Mosslings")).toBeDisabled();
    await act(async () => router.navigate("/heroes?view=skills&class=Lamplighter&faction=Mosslings"));
    expect(screen.getByText(/No Lamplighter among the heroes of the Mosslings\./)).toBeInTheDocument();
    await click(option("Class", "Fisher"));
    expect(addressOf(router)).toBe("/heroes?view=skills&class=Fisher&faction=Mosslings");
    expect(card("Idle Hum")).toBeInTheDocument();
  });
});

describe("a link", () => {
  it("from a hero to the skills goes to the top only after the step, or Back would find the list at its top", async () => {
    const router = await openAt("/heroes?open=Wick");
    const seen: string[] = [];
    vi.spyOn(window, "scrollTo").mockImplementation(() => void seen.push(addressOf(router)));
    await click(screen.getByRole("link", { name: /^What these \d+ skills do$/ }));
    await vi.waitFor(() => expect(seen).toEqual([`${tree}&hero=Wick`]));
    vi.restoreAllMocks();
  });

  it.each([
    ["to a skill", "/heroes?open=Skill_Spark", "/heroes?open=Skill_Spark&view=skills&faction=Faction_Lantern&class=Fisher"],
    ["to a skill of several trees", "/heroes?open=Skill_Swing", "/heroes?open=Skill_Swing&view=skills"],
    ["to the tree of a class", "/heroes?open=Tree_Net", "/heroes?view=skills&class=Fisher"],
    ["to the tree of a faction", "/heroes?open=Tree_Lantern", "/heroes?view=skills&faction=Faction_Lantern"],
    ["to the tree of both", "/heroes?open=Tree_Both", "/heroes?view=skills&faction=Faction_Lantern&class=Fisher"],
    ["to a hero", "/heroes?view=skills&open=Hero_Ember", "/heroes?open=Hero_Ember"],
  ])("%s opens where it is", async (_, address, expected) => {
    expect(addressOf(await openAt(address))).toBe(expected);
  });
});
