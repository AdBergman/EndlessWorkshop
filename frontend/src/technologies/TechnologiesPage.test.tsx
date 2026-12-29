import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import { MyGameContext, type MyGame } from "@/game/myGame";
import TechnologiesPage from "./TechnologiesPage";

const answers = vi.fn<(path: string) => Response | Promise<Response>>();
const game: Record<string, unknown> = {
  "/api/game/technologies": backendAnswer,
  "/api/game/cities": cities,
  "/api/game/info": info,
  "/api/game/units": units,
};
const answerOf = (path: string) => Response.json(game[path]);

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answers.mockReset().mockImplementation(answerOf);
  vi.stubGlobal("fetch", async (path: string) => answers(path));
});

afterEach(() => vi.unstubAllGlobals());

/** @param game what the reader has said that they play */
async function openAt(address: string, game: MyGame = {}) {
  const page = (
    <MyGameContext value={[game, () => undefined]}>
      <TechnologiesPage />
    </MyGameContext>
  );
  const router = createMemoryRouter([{ path: "/tech", element: page }], { initialEntries: [address] });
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
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => screen.getByRole("table", { name: "Technologies" });
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ");
/** The names that open a row. They repeat in what others need. */
const names = () => [...table().querySelectorAll<HTMLElement>("[data-opens]")];
const nameIn = (name: string) => names().find((one) => one.textContent === name)!;
const shown = () => names().map((one) => one.textContent);
/** The headings of the groups, and the names under them. */
const lines = () => within(table()).getAllByRole("row").slice(1).map((row) => row.querySelector("[data-opens]")?.textContent ?? wordsOf(row));
/** One cell of a row, by the title of its column. Every fact stands in a line of its own. */
const cell = (name: string, title: string) => {
  const index = within(table()).getAllByRole("columnheader").findIndex((one) => one.textContent === title);
  return linesOf(nameIn(name).closest("tr")!.children[index]);
};
const linesOf = (place: Element) => (place.children.length > 0 ? [...place.children] : [place]).map((line) => wordsOf(line)?.trim());
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const details = () => within(screen.getByRole("region", { name: "Technology details" }));
/** What stands in the details under the name of what it opens. */
const about = (name: string) => wordsOf(details().getByRole("heading", { level: 3, name }).closest("li")!)?.slice(name.length).trim();
/** One line of the facts about it. */
const fact = (name: string) => wordsOf(details().getByText(name, { selector: "dt" }).nextElementSibling!);
/** They are open from the beginning, as for a reader who has left them open. */
const withFilters = () => localStorage.setItem("filtersOpen", "true");
const choose = (filter: string, name: string) =>
  click(within(screen.getByRole("group", { name: filter })).getByRole("button", { name: new RegExp(`^${name}`) }));

describe("the technologies page", () => {
  it("has the Eras under each other, each with what its technologies share", async () => {
    await openAt("/tech?faction=Faction_Lantern");
    expect(lines()).toEqual([
      "Era 1 1 technology Each technology you research makes the next one dearer. ",
      "Rope",
      expect.stringMatching(/^Era 2.?1 technology unlocks after 2 technologies/),
      "Ground Lens",
      expect.stringMatching(/^Era 3.?1 technology unlocks after 3 technologies/),
      "Twin Mirror",
      "From quests",
      "Talking to Owls",
    ]);
    expect(title()).toBe("4 technologies");
    await click(button("Remove the filter Lantern Guild"));
    expect(title()).toMatch(/^All \d+ technologies$/);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("says in the row what a technology opens and gives, and what stands in its way", async () => {
    await openAt("/tech?faction=Faction_Lantern");
    expect(cell("Rope", "Unlocks")).toEqual(["Soup Kitchen improvement", "Dim the Lamps order", "Wax Works converter"]);
    // The faction starts with it, so it costs nothing.
    expect(cell("Rope", "Price")).toEqual(["Known"]);
    expect(cell("Twin Mirror", "Effect")).toEqual([
      "Strangers offer to carry the lamp",
      "Choose 1 of 5 Heroes, level 2 to 4",
      "Gives Silver Snuffer equipment",
    ]);
    expect(cell("Twin Mirror", "Price")).toEqual(["from 57 Science"]);
    expect(cell("Twin Mirror", "Requires")).toEqual(["Rope", "Exclusive with Ground Lens"]);
    expect(cell("Talking to Owls", "Requires")).toEqual(["Quest Afraid of the Dark"]);
    expect(cell("Talking to Owls", "Effect")).toContain("Gives (7 + 3 × Era) Dust");
    expect(within(nameIn("Ground Lens").closest("tr")!).getByText("Only Lantern Guild")).toBeInTheDocument();
  });

  it("has one link for many units that a technology lets others become", async () => {
    const technologies = structuredClone(backendAnswer);
    const lens = technologies.technologies.find(({ ref }) => ref.name === "Ground Lens")!;
    lens.unlocks = Array.from({ length: 6 }, () => lens.unlocks[0]);
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? Response.json(technologies) : answerOf(path)));
    await openAt("/tech?faction=Faction_Lantern");
    expect(cell("Ground Lens", "Unlocks")).toEqual(["6 units to specialize into"]);
  });

  it("says what an Era brings for the chosen faction", async () => {
    withFilters();
    // An Era has a heading where the faction has something to research in it.
    const [any] = backendAnswer.technologies;
    const cart = { ...any, ref: { ...any.ref, key: "Tech_Cart", name: "Cart" }, era: 3, onlyFor: [], requires: [], excludes: [] };
    const withCart = { ...backendAnswer, technologies: [...backendAnswer.technologies, cart] };
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? Response.json(withCart) : answerOf(path)));
    await openAt("/tech?faction=Faction_Reed");
    const brings = screen.getByText("Effects of Era 3").closest("details")!;
    expect(within(brings).getAllByRole("listitem", { hidden: true }).map(wordsOf)).toEqual(["Heron", "−1 Supper eaten", "+2 Songs"]);
    await choose("Faction", "Lantern Guild");
    expect(screen.queryByText("Effects of Era 3")).not.toBeInTheDocument();
  });

  it("keeps the filters in the address, and counts what each would leave", async () => {
    withFilters();
    const router = await openAt("/tech");
    expect(title()).toBe("All 5 technologies");
    await choose("Faction", "Reed Folk");
    expect(shown()).toEqual(["Rope", "Endless Wick"]);
    expect(within(screen.getByRole("group", { name: "Field" })).getByRole("button", { name: "Company 1" })).toBeInTheDocument();
    await choose("Field", "Company");
    expect(shown()).toEqual(["Endless Wick"]);
    expect(router.state.location.search).toBe("?faction=Faction_Reed&field=Company");
    await click(button("Take all filters off"));
    expect(shown()).toHaveLength(5);
  });

  it("finds an Era, and what needs another technology, excludes one, or comes from a quest", async () => {
    withFilters();
    const router = await openAt("/tech?era=2");
    expect(shown()).toEqual(["Ground Lens"]);
    await choose("Era", "Era 2");
    await choose("Requires", "Another technology");
    expect(shown()).toEqual(["Twin Mirror"]);
    expect(router.state.location.search).toBe("?needs=technology");
    await choose("Requires", "A choice");
    expect(shown()).toEqual(["Ground Lens", "Twin Mirror"]);
    await choose("Requires", "A quest");
    expect(shown()).toEqual(expect.arrayContaining(["Endless Wick", "Talking to Owls"]));
  });

  it("sorts by a column without the Eras, and goes back to them", async () => {
    const router = await openAt("/tech");
    await click(within(table()).getByRole("button", { name: /^Price/ }));
    expect(router.state.location.search).toBe("?sort=price");
    expect(shown().slice(0, 3)).toEqual(["Rope", "Ground Lens", "Twin Mirror"]);
    expect(lines()).toEqual(shown());
    expect(cell("Ground Lens", "Era")).toEqual(["2"]);
    await click(button("By Era"));
    expect(router.state.location.search).toBe("");
    expect(lines()[0]).toMatch(/^Era 1/);
  });

  it("shows what only others have when the faction has nothing like it", async () => {
    withFilters();
    const router = await openAt("/tech?faction=Faction_Reed");
    await type(screen.getByLabelText(/^Search technologies/), "mirror");
    expect(shown()).toEqual(["Twin Mirror"]);
    expect(screen.getByText(/shown from all factions/).closest("p")).toHaveTextContent("mirror: not for Reed Folk, shown from all factions");
    await act(async () => userEvent.clear(screen.getByLabelText(/^Search technologies/)));
    await type(screen.getByLabelText(/^Search technologies/), "lamp");
    expect(shown()).toEqual(["Rope"]);
    await click(button("Show the 2 outside these filters"));
    expect(shown()).toEqual(["Rope", "Ground Lens", "Twin Mirror"]);
    await act(() => router.navigate(-1));
    expect(shown()).toEqual(["Rope"]);
  });

  it("says once when nothing is found, and names a part of a search that finds nothing", async () => {
    withFilters();
    await openAt("/tech?q=mirror&field=Trade");
    expect(shown()).toEqual([]);
    expect(title()).toBe("0 technologies");
    expect(screen.getByText('No technology matches "mirror" with these filters.')).toBeInTheDocument();
    await click(button("Without filters"));
    expect(shown()).toEqual(["Twin Mirror"]);
    await type(screen.getByLabelText(/^Search technologies/), ", zzz");
    expect(shown()).toEqual(["Twin Mirror"]);
    expect(screen.getByText("zzz").closest("p")).toHaveTextContent("zzz: nothing found here");
  });

  it("shows only what no other faction has for who comes from its page, and all of it with one press", async () => {
    const router = await openAt("/tech?faction=Faction_Reed&own=1");
    expect(shown()).toEqual(["Endless Wick"]);
    await click(button("Remove the filter Unique to the Reed Folk"));
    expect(shown()).toEqual(["Rope", "Endless Wick"]);
    expect(router.state.location.search).toBe("?faction=Faction_Reed");
  });

  it("says which answer in a quest gives a technology", async () => {
    await openAt("/tech?faction=Faction_Reed&open=Tech_Wick");
    expect(fact("Source")).toBe("Quest: Afraid of the Dark, if you choose Light a candle, only for the Reed Folk");
  });

  it("has the details closed until a name is pressed, and Back leads to the one before", async () => {
    const router = await openAt("/tech?faction=Faction_Lantern#era-2");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    await click(nameIn("Twin Mirror"));
    // The place stays, so Back does not move the table.
    expect(router.state.location.search + router.state.location.hash).toBe("?faction=Faction_Lantern&open=Tech_Mirror#era-2");
    expect(fact("Requires")).toBe("Rope, Era 1");
    // The two of a choice side by side.
    expect(fact("Exclusive with")).toMatch(/^Ground Lens, Era 2.?Beacon out of the Spark.?Lets a Spark/);
    // The row has said the rest.
    expect(details().queryByText("Effect")).not.toBeInTheDocument();

    await click(details().getByRole("button", { name: "Rope" }));
    expect(fact("Price")).toMatch(/^None, it is a starting technology/);
    expect(about("Soup Kitchen")).toBe("80 Labour, one per City−1 Supper eaten+2 Songs");
    expect(about("Dim the Lamps")).toBe("The army waits in the dark.");
    expect(about("Wax Works")).toBe("Turns Labour into candles.");
    expect(fact("Required by")).toBe("Twin Mirror, Era 3");
    expect(fact("Other source")).toContain("Trait: Born with Rope");
    // The keyboard is at the row that has opened.
    expect(nameIn("Rope")).toHaveFocus();
    await act(async () => router.navigate(-1));
    expect(nameIn("Twin Mirror")).toHaveAttribute("aria-expanded", "true");
  });

  it("says what a unit gains by it, and leaves its name when that cannot be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementation((path) => (path === "/api/game/units" ? new Response(null, { status: 503 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Lens");
    expect(about("Beacon")).toBe("");
    expect(details().getByText(/^The changes could not be loaded/)).toBeInTheDocument();
    answers.mockImplementation(answerOf);
    await click(details().getByRole("button", { name: "Try again" }));
    expect(document.activeElement).not.toBe(document.body);
    expect(about("Beacon")).toMatch(/^out of the Spark for 350 Copper and 5 Lamp Oil ?\+31 Health/);
  });

  it("keeps the names of the buildings when what they do cannot be loaded, and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementation((path) => (path === "/api/game/cities" ? new Response(null, { status: 503 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Rope");
    expect(screen.getByRole("alert")).toHaveTextContent("The effects of the buildings could not be loaded. Try again");
    expect(about("Soup Kitchen")).toBe("");
    answers.mockImplementation(answerOf);
    await click(button("Try again"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(about("Soup Kitchen")).toContain("+2 Songs");
  });

  it("asks for the units, which have the pictures, only when the list stands", async () => {
    let arrive = (_: Response) => {};
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? new Promise((resolve) => (arrive = resolve)) : answerOf(path)));
    await openAt("/tech");
    expect(answers).not.toHaveBeenCalledWith("/api/game/units");
    await act(async () => arrive(Response.json(backendAnswer)));
    expect(answers).toHaveBeenCalledWith("/api/game/units");
  });

  it("says that the technology of a link is gone, and leads from there to the table", async () => {
    answers.mockImplementation((path) => (path.startsWith("/api/game/things/") ? new Response("", { status: 404 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Candle");
    expect(details().getByText("Entry not found. Check the address, or search.")).toBeInTheDocument();
    await click(details().getByRole("button", { name: "Close details" }));
    expect(document.querySelector("tbody [data-opens]")).toHaveFocus();
  });

  it.each([
    ["a shared plan", "?share=5a1f0c1e-0000-4000-8000-000000000001&faction=Faction_Reed", true],
    ["the own plan", "?view=plan&faction=Faction_Reed&list=units", false],
    ["the order of a game", "?order=Tech_Rope+Tech_Zyxmill&faction=Faction_Reed&known=4", false],
  ])("opens for the faction of an address from before that led to %s", async (_, search, isShared) => {
    localStorage.setItem("plans", '[{"id":1,"name":"Mine","faction":{"key":"Faction_Reed","name":"Reed Folk"},"technologies":[{"key":"Tech_Wick","name":"Endless Wick"}]}]');
    await openAt(`/tech${search}`);
    expect(shown()).toEqual(["Rope", "Endless Wick"]);
    expect(screen.queryAllByText("Saved plans are gone since version 2.0.")).toHaveLength(isShared ? 1 : 0);
    expect(answers).not.toHaveBeenCalledWith(expect.stringContaining("builds"));
  });

  it("can be used while the technologies are on the way", async () => {
    let arrive = (_: Response) => {};
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? new Promise((resolve) => (arrive = resolve)) : answerOf(path)));
    withFilters();
    await openAt("/tech");
    expect(screen.getByText("Loading technologies")).toBeInTheDocument();
    await type(screen.getByLabelText(/^Search technologies/), "soup");
    await act(async () => arrive(Response.json(backendAnswer)));
    expect(screen.getByLabelText(/^Search technologies/)).toHaveFocus();
    expect(shown()).toEqual(["Rope"]);
  });
});

describe("the way to an Era", () => {
  /** A phone, or a wide window. */
  const inAWindow = (isSmall: boolean) =>
    vi.stubGlobal("matchMedia", () => ({ matches: isSmall, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  const placeOf = ({ state: { location } }: Awaited<ReturnType<typeof openAt>>) => location.search + location.hash;

  beforeEach(() => {
    // jsdom has no dialogs. In a small window the filters are one over the page.
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
  });
  afterEach(() => vi.restoreAllMocks());

  it("is on a phone a choice that filters nothing", async () => {
    inAWindow(true);
    const [any] = backendAnswer.technologies;
    const many = Array.from({ length: 40 }, (_, index) => ({ ...any, ref: { ...any.ref, key: `Tech_${index}` } }));
    const withMany = { ...backendAnswer, technologies: [...backendAnswer.technologies, ...many] };
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? Response.json(withMany) : answerOf(path)));
    const router = await openAt("/tech");
    const choice = screen.getByRole("combobox", { name: "Go to Era" });
    await act(async () => userEvent.selectOptions(choice, "Era 2"));
    expect(placeOf(router)).toBe("#era-2");
    expect(document.activeElement).toHaveTextContent(/^Era 2/);
    expect(choice).toHaveDisplayValue("Go to Era");
  });

  it.each([
    ["a phone, where the filters stand far above it", true, "#era-2"],
    ["a wide window, where the filters stay in view", false, ""],
  ])("leads to mine after a filter on %s", async (_, isSmall, place) => {
    inAWindow(isSmall);
    // The reader is above the whole list.
    vi.spyOn(HTMLTableSectionElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500));
    withFilters();
    const router = await openAt("/tech", { era: 2 });
    if (isSmall) await click(button("Filters"));
    const dust = () => screen.getByRole("group", { name: "Yield" }).querySelector("button")!;
    await click(dust());
    expect(placeOf(router)).toBe(`?helps=dust${place}`);
    // Whoever takes it away stays at the filters.
    await click(dust());
    expect(placeOf(router)).toBe("");
  });

  it("does not take a reader away from the search field", async () => {
    inAWindow(true);
    vi.spyOn(HTMLTableSectionElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500));
    const router = await openAt("/tech", { era: 2 });
    await click(button("Filters"));
    await type(screen.getByLabelText(/^Search technologies/), "rope");
    expect(placeOf(router)).toBe("?q=rope");
  });
});
