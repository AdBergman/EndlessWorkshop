import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { approval } from "@/game/answers/approval";
import { cities as backendAnswer } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies } from "@/game/answers/technologies";
import { units as unitsAnswer } from "@/game/answers/units";
import type { Building, BuildingLine, CitiesAnswer, Yield } from "@/game/cityTypes";
import { forgetAll } from "@/game/load";
import type { Approval, ApprovalCause, EffectLine, Kind, Source, YieldKind } from "@/game/types";
import { rowsOf } from "@/parts/rowsOf";
import CitiesPage from "./CitiesPage";

const [lantern, owl, reed] = info.majorFactions.map(({ kind, key, name }) => ({ kind, key, name }));
const torch = backendAnswer.districts.find(({ building }) => building.ref.name === "Reed Torch")!.building.ref;
const pictures: Partial<Record<YieldKind, string>> = { dust: "DustColored", food: "FoodColored", industry: "IndustryColored" };

/** A line such as "+3 Dust per Moth", and what the backend reads from it. */
function gives(amount: number, of: YieldKind, when = "", districts: BuildingLine["districts"] = []) {
  const effect: BuildingLine = { text: [{ text: `+${amount} ` }, { text: ` ${of} ${when}`.trimEnd(), icon: pictures[of] }], districts, change: { how: "gives", of: [of] } };
  const read: Yield = { of, amount, ...(when && { when }), districts };
  return { effect, read };
}

/** An improvement that everybody can build from the second Era on. */
function improvement(name: string, lines: ReturnType<typeof gives>[], rest: Partial<Building> = {}): Building {
  return {
    ref: { kind: "improvement", key: `Improvement_${name}`, name },
    era: 2,
    eraByFaction: [],
    onlyFor: [],
    limit: "onePerCity",
    costs: [{ purpose: "build", amount: 1200, currency: { kind: "term", key: "GameIndustry", name: "Labour" } }],
    yields: lines.map((line) => line.read),
    saves: [],
    effects: lines.map((line) => line.effect),
    givesUnits: [],
    sources: [{ way: "technology", from: { kind: "technology", key: "Tech_Lens", name: "Ground Lens" }, era: 2, sometimes: false, onlyFor: [] }],
    ...rest,
  };
}

const shrine = improvement("Moth Shrine", [gives(2, "industry"), gives(5, "dust")]);
const vault = improvement("Wax Vault", [gives(9, "dust"), gives(1, "food")]);
const arcade = improvement("Arcade", [gives(30, "dust", "per War")]);
const reeds = improvement("Reed Barn", [gives(4, "dust", "on Reed Torch", [torch])]);
const [attic, post, reedTorch] = backendAnswer.districts;
/** The Attic, which everybody has, gets Dust beside a Lamp Post. The Reed Folk have a Reed Torch in its place. */
const besideAPost: CitiesAnswer = {
  ...backendAnswer,
  districts: [
    {
      ...attic,
      adjacency: [
        {
          text: [{ text: "+1 Dust" }],
          of: "dust",
          amount: 1,
          each: false,
          beside: [{ name: "Lamp Post", districts: [torch, post.building.ref] }],
        },
      ],
    },
    post,
    reedTorch,
  ],
};
const more = (...improvements: Building[]): CitiesAnswer => ({
  ...backendAnswer,
  improvements: [...backendAnswer.improvements, ...improvements],
});

let answer: CitiesAnswer;
/** What the page asks for besides, by address. Whatever is not here is not found, and a number is how it fails. */
let others: Record<string, unknown>;
/** The addresses that it has asked for. */
let asked: string[];
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  localStorage.setItem("filtersOpen", "true");
  answer = backendAnswer;
  others = { "/api/game/info": info };
  asked = [];
  // jsdom has no dialogs yet.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal("fetch", async (path: string) => {
    asked.push(path);
    const wanted = path === "/api/game/cities" ? answer : others[path];
    if (typeof wanted === "number") return new Response("", { status: wanted });
    return wanted ? Response.json(wanted) : new Response("", { status: 404 });
  });
});

afterEach(() => vi.unstubAllGlobals());

// The page loads it once a list stands. No test waits for that.
beforeAll(() => import("./later"));

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/cities", element: <CitiesPage /> }], { initialEntries: [address] });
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
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => screen.getByRole("table");
const label = () => table().getAttribute("aria-label")!;
const wordsOf = (element: Element) => element.textContent?.replace(/\s+/g, " ").trim();
const onPhone = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
/** The names in the order of the list, and the headings of its groups. */
const names = () =>
  within(table())
    .getAllByRole("row")
    .filter((one) => one.dataset.key || one.className.includes("group"))
    .map((one) => wordsOf(one.querySelector("[data-opens]") ?? one));
/** A row as somebody copies it: column by column, with a semicolon between the lines of one. */
function row(name: string) {
  const { key } = within(table()).getByRole("button", { name }).closest("tr")!.dataset;
  return rowsOf(label())
    .find(([first]) => first === key)!
    .slice(1)
    .map((cell) => `${cell ?? ""}`);
}
const column = (title: string) => rowsOf(label())[0].indexOf(title) - 1;
const cell = (name: string, title: string) => row(name)[column(title)];
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const details = () => within(screen.getByRole("region", { name: /^(Improvement|District|Resource|City) details$/ }));
const section = (name: string) => wordsOf(details().getByRole("heading", { name }).closest("section")!)?.slice(name.length).trim();
/** What stands beside a name at the right: "Unlocked by", "Faction". */
const fact = (name: string) => wordsOf(details().getByText(name, { selector: "dt" }).nextElementSibling!);
const rowAbove = () => document.querySelector("tr[aria-current]");
const hasFact = (name: string) => details().queryByText(name, { selector: "dt" }) !== null;
const filter = (group: string, name: string) => within(screen.getByRole("group", { name: group })).getByRole("button", { name: new RegExp(`^${name}( \\d+)?$`) });
const openRow = () => wordsOf(table().querySelector("[data-opens][aria-expanded=true]")!);
const tabs = () => within(screen.getByRole("navigation", { name: "Parts of Cities" }));

describe("the list of improvements", () => {
  it("has one row for a building and the version of one faction, by Era", async () => {
    await openAt("/cities");
    expect(title()).toBe("All 2 improvements");
    expect(names()).toEqual(["Soup Kitchen", "Long Perch"]);
    expect(row("Soup Kitchen")).toEqual([
      "Soup Kitchen",
      "−1 Supper eaten; +2 Songs; Reed Folk: +15% Soup in this City, +2 Copper on Reed Torch, +1 Night Honey on Empire," +
        " −15% Copper cost on Lamp Posts Districts instead of −1 Supper eaten, +2 Songs",
      "80 Labour",
      "Rope",
      "1",
      "One per City",
    ]);
    expect(row("Long Perch")).toEqual(["Long Perch; Not for the Reed Folk", "2 Drifters, once", "65 Labour", "Night Owls Population", "not fixed", "One per empire"]);
  });

  it("says which answer in a quest unlocks a building", async () => {
    const by = (answer: string): Source => ({
      way: "quest",
      from: { kind: "quest", key: `Quest_${answer}`, name: "Lights Out" },
      answer,
      sometimes: false,
      onlyFor: [],
    });
    answer = more({ ...shrine, sources: [by("Sleep"), by("Read"), by("Read")] });
    await openAt("/cities");
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Quest Lights Out, if you choose Sleep; Quest Lights Out, if you choose Read");
  });

  it("shows a faction only its own version, and says what needs others", async () => {
    await openAt("/cities");
    await click(filter("Faction", reed.name));
    expect(title()).toBe("1 improvement");
    expect(button("Remove the filter Reed Folk")).toBeInTheDocument();
    expect(cell("Soup Kitchen", "Improvement")).toBe("Soup Kitchen; Only Reed Folk");
    expect(cell("Soup Kitchen", "Effect")).toMatch(/^\+15% Soup in this City; /);
    expect(cell("Soup Kitchen", "Price")).toBe("–");
    expect(cell("Soup Kitchen", "Unlocked by")).toBe("From the start");
    expect(screen.getByText("1 more need a foreign Population.")).toBeInTheDocument();
  });

  it("starts with the newest Era of those that are asked for", async () => {
    answer = more(shrine);
    await openAt(`/cities?faction=${lantern.key}`);
    expect(names()).toEqual(["Soup Kitchen", "Moth Shrine", "Long Perch"]);
    await click(filter("Era", "By Era 2"));
    expect(names()).toEqual(["Moth Shrine", "Soup Kitchen", "Long Perch"]);
    expect(screen.getByText("1 of these have no fixed Era.")).toBeInTheDocument();
  });

  it("leaves those without a fixed Era, and those that a minor faction brings", async () => {
    answer = more(shrine);
    const [perch] = backendAnswer.improvements.filter(({ ref }) => ref.name === "Long Perch");
    others["/api/game/factions"] = { major: [], minor: [{ buildings: [{ ref: perch.ref }] }] };
    const router = await openAt("/cities");
    await click(filter("Era", "No fixed Era"));
    expect(names()).toEqual(["Long Perch"]);
    await click(filter("Era", "No fixed Era"));
    await click(filter("Faction", "Minor factions"));
    expect(title()).toBe("1 improvement");
    expect(button("Remove the filter Minor factions")).toBeInTheDocument();
    expect(names()).toEqual(["Long Perch"]);
    // No other list has something of theirs.
    await click(tabs().getByRole("link", { name: "Districts" }));
    expect(router.state.location.search).toBe("?view=districts");
  });

  it("says when it is not known what the minor factions bring", async () => {
    await openAt("/cities?faction=minor");
    expect(screen.getByText("The improvements of the minor factions could not be loaded.")).toBeInTheDocument();
  });

  it("is sorted by a press on a title, and the address keeps it", async () => {
    answer = more({ ...shrine, costs: [{ ...shrine.costs[0], amount: 20 }] });
    const router = await openAt("/cities");
    await click(button("Price"));
    expect(names()).toEqual(["Moth Shrine", "Long Perch", "Soup Kitchen"]);
    expect(router.state.location.search).toBe("?sort=price");
  });

  it("looks for words also outside the faction, and says so", async () => {
    await openAt(`/cities?faction=${lantern.key}&q=honey`);
    // The other one is for the plan.
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("honey: not for the Lantern Guild, shown from all improvements");
    // Once is enough. How others unlock it is of no use to this faction.
    expect(row("Soup Kitchen").join().match(/Lantern Guild/g)).toHaveLength(1);
    expect(cell("Soup Kitchen", "Improvement")).toContain("Not for the Lantern Guild");
    await click(button("Soup Kitchen"));
    // Whom it is for stands under the name.
    expect(cell("Soup Kitchen", "Improvement")).toContain("Only Reed Folk");
    expect([hasFact("Faction"), hasFact("Unlocked by")]).toEqual([false, false]);
  });
});

describe("a search", () => {
  it("says in the tabs how much each list has, and leads to the one that has it", async () => {
    const router = await openAt("/cities");
    await act(async () => userEvent.type(screen.getByRole("searchbox"), "tall lamp"));
    expect(tabs().getAllByRole("link").map(wordsOf)).toEqual(["Improvements (0)", "Districts (1)", "Resources (0)", "Adjacency", "Approval"]);
    expect(screen.getByText('No improvement matches "tall lamp".')).toBeInTheDocument();
    await click(screen.getByRole("link", { name: "1 District does." }));
    expect(router.state.location.search).toBe("?q=tall+lamp&view=districts");
    expect(button("Lamp Post")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "1 District" })).toHaveFocus();
  });

  it("counts what stands in the list, on its tab and outside the filters too", async () => {
    const router = await openAt(`/cities?faction=${reed.key}&q=night`);
    const tab = () => wordsOf(tabs().getAllByRole("link")[0]);
    expect(title()).toBe("1 improvement");
    expect(tab()).toBe("Improvements (1)");
    await click(button("Show the 1 outside these filters"));
    expect(title()).toBe("All 2 improvements");
    expect(tab()).toBe("Improvements (2)");
    // The version of the Reed Folk would stand in the same row.
    await act(() => router.navigate(`/cities?faction=${owl.key}&q=soup`));
    expect(title()).toBe("1 improvement");
    expect(screen.queryByText(/outside these filters/)).not.toBeInTheDocument();
  });

  it("leaves the filters that hide everything, and names what finds nothing", async () => {
    const router = await openAt("/cities?view=resources&helps=science&q=honey");
    expect(screen.getByText('No resource matches "honey" with these filters.')).toBeInTheDocument();
    await click(button("Without filters"));
    expect(router.state.location.search).toBe("?view=resources&q=honey");
    await act(async () => userEvent.type(screen.getByRole("searchbox"), ", zzz"));
    expect(screen.getByText("zzz").closest("p")).toHaveTextContent("zzz: nothing found here");
  });
});

describe("what gives a yield", () => {
  it("shows always and most first, then what depends on something, then the other lists, then what only saves", async () => {
    answer = more(shrine, vault, arcade, improvement("Moth Trap", [], { saves: ["dust"] }));
    await openAt("/cities");
    await click(filter("Helps with", "Dust"));
    expect(names()).toEqual(["Soup Kitchen", "Wax Vault", "Moth Shrine", "Arcade", "Districts 2", "Lamp Post", "Attic", "Saves Dust 1", "Moth Trap"]);
    // The line that was asked for comes first.
    expect(cell("Moth Shrine", "Effect")).toBe("+5 dust; +2 industry");
    await click(button("Remove the filter Dust"));
    expect(title()).toBe("All 6 improvements");
  });

  it("leaves out what a faction has no use for, and what needs Districts it cannot have", async () => {
    answer = more(vault, reeds);
    await openAt(`/cities?faction=${owl.key}`);
    expect(within(screen.getByRole("group", { name: "Helps with" })).queryByRole("button", { name: /^Food/ })).not.toBeInTheDocument();
    expect(cell("Wax Vault", "Effect")).toBe("+9 dust");
    expect(cell("Reed Barn", "Effect")).toBe("Nothing for the Owl Court");
    await click(filter("Helps with", "Dust"));
    expect(names()).toContain("Wax Vault");
    expect(names()).not.toContain("Reed Barn");

    // Its details say what the row has left out.
    await click(button("Wax Vault"));
    expect(details().getByText("+1 food", { exact: false, selector: "li, li *" }).closest("div")).toHaveTextContent("+1 foodof no use to the Owl Court");
  });

  it("says when nothing helps yet, and shows the later Eras", async () => {
    answer = { ...more(vault), districts: [] };
    await openAt(`/cities?faction=${lantern.key}&era=1&helps=dust`);
    expect(screen.getByText(/Nothing the Lantern Guild can have by Era 1 helps with Dust\./)).toBeInTheDocument();
    await click(button("Show later Eras"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(cell("Wax Vault", "Effect")).toContain("+9 dust");
  });
});

describe("the list of Districts", () => {
  it("is one press away, and keeps the faction, the Era and what is asked for", async () => {
    const router = await openAt(`/cities?faction=${owl.key}&era=1&helps=dust&open=Improvement_Soup&sort=price`);
    await click(tabs().getByRole("link", { name: "Districts" }));
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
      faction: owl.key,
      era: "1",
      helps: "dust",
      view: "districts",
    });
    expect(title()).toBe("2 Districts");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
  });

  it("says in a row what a District gets from which neighbours, and what makes it dearer", async () => {
    await openAt("/cities?view=districts");
    expect(row("Lamp Post")).toEqual([
      "Lamp Post; One per Territory; Not for the Reed Folk; Era 2 for the Lantern Guild",
      "+4 Copper per Level; +10 Night Honey stock capacity on Empire; −10% Labour cost on Soup Kitchen; " +
        "Flame Honey slots on Wicks, more with each District Level; how many is not known",
      "Each Bog +1 Food; First Lamp Post −2 Food",
      "from 40 Labour, Copper by a rule; +10 per Lamp Post, +3 per District",
      "Rope; Ground Lens",
      "1",
    ]);
    expect(cell("Reed Torch", "District")).toBe("Reed Torch; Only Reed Folk; In place of Lamp Post; Level 1 only");
    expect(cell("Reed Torch", "Base yield")).toBe("–");
    expect(names()).toEqual(["Lamp Post", "Attic", "Reed Torch"]);
    // A whole sentence has no room there, so the rest stands with what it gives, and the details say all of it.
    expect(cell("Attic", "Unlocked by")).toBe("Hero");
    expect(cell("Attic", "Base yield")).toMatch(/Out of boxes$/);
    await click(button("Attic"));
    expect(fact("Unlocked by")).toBe("A Hero builds it out of boxes.");
  });

  it("has what a trait of the chosen faction adds, and not what it takes away", async () => {
    await openAt(`/cities?view=districts&faction=${lantern.key}`);
    expect(cell("Lamp Post", "Base yield")).toMatch(/Soup Kitchen; Traits of the Lantern Guild:; Posts hold no Night Honey\.; \+3 Wicks per Level$/);
    expect(screen.getByText(/^With the Lantern Guild, 1 of these also give/)).toHaveTextContent("+2 Moths on Districts of level 2 or higher.");
  });

  it("finds for a faction also what only its traits make give a yield", async () => {
    const traits = [{ faction: lantern, lines: [gives(3, "approval").effect], general: [] }];
    answer = { ...backendAnswer, districts: [{ ...attic, traits }, post, reedTorch] };
    const router = await openAt(`/cities?view=districts&helps=approval&faction=${lantern.key}`);
    expect(names()).toEqual(["Attic"]);
    await act(() => router.navigate(`/cities?view=districts&helps=approval&faction=${owl.key}`));
    expect(names()).toEqual([]);
  });

  it("says once in a cell that something has to stand beside it", async () => {
    const more = { ...post.adjacency[1], of: "dust" as const, amount: 5, beside: [{ name: "Town Hall", districts: [] }] };
    answer = { ...backendAnswer, districts: [{ ...post, adjacency: [...post.adjacency, more] }] };
    await openAt("/cities?view=districts");
    expect(cell("Lamp Post", "What it gets from neighbors")).toBe("Each Bog +1 Food; First Lamp Post −2 Food; Town Hall +5 Dust");
    expect(within(table()).getAllByText("First")).toHaveLength(1);
    expect(screen.getByText("The District in the row gets the yield.")).toBeInTheDocument();
    expect(screen.getByText("First: only one such neighbor counts. Each: all count.")).toBeInTheDocument();
  });

  it("shows a faction its own Era, and its own way to unlock", async () => {
    await openAt(`/cities?view=districts&faction=${lantern.key}`);
    expect(names()).toEqual(["Attic", "Lamp Post"]);
    expect(cell("Lamp Post", "Unlocked by")).toBe("Ground Lens");
  });

  it("says once what a level needs, with what is different for the chosen faction", async () => {
    const [weight] = backendAnswer.levelWeights;
    answer = { ...backendAnswer, levelWeights: [...backendAnswer.levelWeights, { ...weight, name: torch.name, district: torch }] };
    await openAt("/cities?view=districts");
    const rule = () => wordsOf(button("How Districts work").parentElement!);
    await click(button("How Districts work"));
    expect(rule()).toContain("Reed Torch does not count.");
    await click(filter("Faction", lantern.name));
    expect(rule()).toContain("Level 2 requires 3 Districts beside it, level 3 requires 5.");
    expect(rule()).toContain("Attic counts as 4.Lamp Post counts as 2.");
    await click(filter("Faction", owl.name));
    expect(rule()).toContain("Reed Torch: no fixed Era, 6 Moths.");
    expect(cell("Lamp Post", "District")).toContain("Level 2 not certain");
  });

  it("is searched for neighbours, special places and the names of levels too", async () => {
    await openAt("/cities?view=districts");
    for (const words of ["adjacent bog", "beside a wick", "tall"]) {
      await act(async () => userEvent.clear(screen.getByRole("searchbox")));
      await act(async () => userEvent.type(screen.getByRole("searchbox"), words));
      expect(names()).toEqual(["Lamp Post"]);
    }
  });
});

describe("the details of a District", () => {
  it("is found by a link that names only the District", async () => {
    const router = await openAt("/cities?open=District_Post");
    expect(router.state.location.search).toBe("?open=District_Post&view=districts");
    expect(tabs().getByRole("link", { name: "Districts" })).toHaveAttribute("aria-current", "page");
    expect(openRow()).toBe("Lamp Post");
  });

  it("works out the price of the first three and what each level gives", async () => {
    await openAt(`/cities?open=District_Post&faction=${lantern.key}`);
    expect(rowAbove()).toHaveTextContent("from 40 Labour");
    expect(fact("Price")).toMatch(/^First three: 40, 53, 66 Labour. \+3 per other District/);
    expect(section("Levels")).toBe(
      "Level 1+4 DustLevel 2+8 Dust+4 CopperRequires 3 Districts beside itBecomes Tall Lamp PostLevel 3+12 Dust+2 Copper per LevelRequires 5 Districts beside it",
    );
  });

  it("says of the neighbours in its row only how they count, and all of it where it has no row", async () => {
    answer = besideAPost;
    const router = await openAt("/cities?open=District_HeroDen");
    expect(cell("Attic", "What it gets from neighbors")).toBe("First Lamp Post +1 Dust");
    expect(section("Adjacency")).toBe("Only the first Lamp Post counts");
    await act(() => router.navigate("/cities?open=District_HeroDen&q=nothing"));
    expect(section("Adjacency")).toBe("First Lamp Post +1 Dust Only the first counts");
    await click(details().getByRole("button", { name: "Lamp Post" }));
    expect(router.state.location.search).toContain("open=District_Post");
  });

  it("names the traits of all factions, and of a chosen one what its row leaves out", async () => {
    const router = await openAt("/cities?open=District_Post");
    expect(section("Faction traits")).toBe(
      "Lantern Guild:Posts hold no Night Honey.+3 Wicks per Level+2 Moths on Districts of level 2 or higher",
    );
    expect(section("Levels")).toContain("Level 2 or higherMore Honey slots, how many is not knownLevel 2+8 Dust+4 Copper");
    await act(() => router.navigate(`/cities?open=District_Post&view=districts&faction=${lantern.key}`));
    expect(section("Traits of the Lantern Guild")).toBe("+2 Moths on Districts of level 2 or higher");
    expect(section("Levels")).not.toContain("Honey");
  });

  it("turns the lines of its neighbours round, and leads to them", async () => {
    answer = besideAPost;
    await openAt("/cities?open=District_Torch");
    // The Lamp Post names it too, but no faction has both.
    expect(section("Effect on neighbors")).toBe("Only the first countsAttic +1 Dust");
    await click(details().getByRole("button", { name: "Attic" }));
    expect(openRow()).toBe("Attic");
  });

  it("names the Districts that reach a level with it beside them", async () => {
    const [level, ...rest] = post.levels;
    const needs = [
      { amount: 1, of: attic.building.ref, onlyFor: [owl] },
      { amount: 3, onlyFor: [lantern] },
    ];
    answer = { ...backendAnswer, districts: [attic, { ...post, levels: [{ ...level, needs }, ...rest] }, reedTorch] };
    const router = await openAt("/cities?open=District_HeroDen");
    expect(section("Effect on neighbors")).toBe("Level 2 requires 1 Attic beside it: Lamp Post");
    await act(() => router.navigate(`/cities?open=District_HeroDen&faction=${lantern.key}`));
    expect(details().queryByRole("heading", { name: "Effect on neighbors" })).not.toBeInTheDocument();
  });

  it("says who cannot have it or its neighbours, and what is of no use", async () => {
    const router = await openAt("/cities?open=District_Post");
    expect(fact("Faction")).toBe("All but Reed Folk");
    await act(() => router.navigate(`/cities?open=District_Post&faction=${reed.key}`));
    // It has no row there, so its details say by themselves what it is.
    expect(details().getByRole("heading", { level: 2, name: "Lamp Post" })).toBeInTheDocument();
    expect(details().getByText("Outside the current filters")).toBeInTheDocument();
    expect(section("Effect on neighbors")).toMatch(/Lamp Post −2 Food, not for the Reed Folk$/);
    await act(() => router.navigate(`/cities?open=District_Post&faction=${owl.key}`));
    expect(section("Adjacency")).toContain("Each Bog +1 Food of no use to the Owl Court");
  });

  it("has the rules for its place, also the one without words", async () => {
    await openAt("/cities?open=District_Post");
    expect(fact("Placement")).toBe("Beside a wick2 more rulesNot in a Bog.1 rule that the game's data does not describe");
  });

  it("opens in the list of the improvements where they are asked for what helps", async () => {
    const router = await openAt("/cities?helps=dust");
    await click(button("Lamp Post"));
    expect(router.state.location.search).toBe("?helps=dust&open=District_Post");
    expect(section("Levels")).toBeTruthy();
  });
});

describe("the list of resources", () => {
  const luxury = "Luxury 1 Costs 4 of the resource per City (at least 8), and 5 more per Territory beyond one per City.";

  it("says what each is for, what its Extractor costs and where its price starts", async () => {
    await openAt("/cities");
    await click(tabs().getByRole("link", { name: "Resources" }));
    expect(title()).toBe("All 2 resources");
    expect(names()).toEqual([luxury, "Night Honey", "Strategic 1 No Booster, but pays for units and buildings", "Lamp Oil"]);
    expect(row("Lamp Oil")).toEqual(["Lamp Oil", "1 unit, 1 Extractor", "", "Not known"]);
    expect(row("Night Honey")).toEqual(["Night Honey", "−1 Supper eaten; +2 Songs", "25 Labour, 2 Lamp Oil", "50 Dust"]);
    await click(button("How resources work"));
    expect(
      screen.getByText(
        "A Resource Booster costs 4 of its resource per City (at least 8), and 5 more per Territory beyond one per City. It lasts 6 turns. " +
          "The game speed changes the price, not the duration.",
      ),
    ).toBeVisible();
  });

  it("counts for a faction only its own units, and says when it cannot tell whose they are", async () => {
    others["/api/game/units"] = unitsAnswer;
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(cell("Lamp Oil", "As a Booster, for 6 turns")).toBe("1 Extractor");
    // It takes no row away.
    expect(button("Filters")).toBeInTheDocument();
    await click(button(`Remove the filter for the ${owl.name}`));
    expect(cell("Lamp Oil", "As a Booster, for 6 turns")).toBe("1 unit, 1 Extractor");

    cleanup();
    forgetAll();
    delete others["/api/game/units"];
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(cell("Lamp Oil", "As a Booster, for 6 turns")).toBe("1 unit of all factions, 1 Extractor");
  });

  it("counts a unit that belongs to no faction for each of them", async () => {
    const units = unitsAnswer.units.map((unit) => ({ ...unit, faction: undefined }));
    others["/api/game/units"] = { ...unitsAnswer, units };
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(cell("Lamp Oil", "As a Booster, for 6 turns")).toBe("1 unit, 1 Extractor");
  });

  it("leaves those whose Resource Booster helps", async () => {
    const [oil, honey] = backendAnswer.resources;
    answer = { ...backendAnswer, resources: [oil, { ...honey, booster: [gives(20, "dust").effect] }] };
    await openAt("/cities?view=resources");
    await click(filter("Helps with", "Dust"));
    expect(title()).toBe("1 resource");
    expect(cell("Night Honey", "As a Booster, for 6 turns")).toContain("+20 dust");
  });

  it.each(["songs", "honey press", "soup kitchen"])("is searched for what a resource gives and for who makes it: %s", async (q) => {
    await openAt(`/cities?view=resources&q=${q}`);
    expect(names()).toEqual([luxury, "Night Honey"]);
  });
});

describe("the details of a resource", () => {
  it("is found by a link that names only its Extractor, and leads on to who else makes it", async () => {
    const router = await openAt("/cities?open=Extractor_Honey");
    expect(router.state.location.search).toBe("?open=Resource_Honey&view=resources");
    // What it gives stands in the row above, and here only what is so for every booster.
    expect(cell("Night Honey", "As a Booster, for 6 turns")).toContain("+2 Songs");
    expect(section("Resource Booster")).not.toContain("+2 Songs");
    // The sign of its price has its name here. The heading of the group says what kind of resource it is.
    expect(cell("Night Honey", "Extractor price")).toBe("25 Labour, 2 Lamp Oil");
    expect(section("Source")).toContain("Honey Press, 25 Labour and 2 Lamp Oil+1 Night Honey per Level");
    expect(hasFact("Type")).toBe(false);
    expect(fact("Price")).toBe("50 Dust at 0 in stock30 Dust at 20 in stock22 Dust at 60 in stock");
    expect(fact("Marketplace")).toBe("Falls as the stock grows, but not below 22 Dust. Each one bought in the last 7 turns adds 2 Dust.");

    // The list beside it stays, and what has no row in it says its name.
    await click(details().getByRole("button", { name: "Soup Kitchen" }));
    expect(details().getByRole("heading", { level: 2, name: "Soup Kitchen" })).toBeInTheDocument();
    expect(label()).toBe("Resources");
    await act(() => router.navigate(-1));
    expect(openRow()).toBe("Night Honey");
  });

  it("says once what a player pays and gets on the market", async () => {
    const [oil, honey] = backendAnswer.resources;
    answer = { ...backendAnswer, resources: [oil, honey], resourceRules: { ...backendAnswer.resourceRules, buying: 3, selling: 0.5 } };
    await openAt("/cities?view=resources&open=Resource_Honey");
    expect(fact("Trading")).toBe("You buy at 3 times the Marketplace's price and sell at half of it.");
  });

  it("names whatever else gives it, and whose that is", async () => {
    const [oil, honey] = backendAnswer.resources;
    const hive = { ref: { kind: "technology" as const, key: "Tech_Hive", name: "Hive Mind" }, faction: owl, effects: [gives(1, "dust", "on City Hall").effect] };
    answer = { ...backendAnswer, resources: [oil, { ...honey, givenBy: [hive, ...honey.givenBy] }] };
    await openAt("/cities?open=Resource_Honey");
    expect(section("Source")).toContain(`Hive Mind, ${owl.name}+1 dust on City Hall`);
    expect(details().getByRole("link", { name: "Hive Mind" })).toHaveAttribute("href", "/tech?open=Tech_Hive");
  });

  it("says what is paid with it: what the faction can have first, and only six of a kind at once", async () => {
    const [oil, honey] = backendAnswer.resources;
    const lamps = Array.from({ length: 8 }, (_, index) => improvement(`Lamp ${index}`, []));
    lamps[7].onlyFor = [owl];
    lamps[0].onlyFor = [reed];
    answer = { ...more(...lamps), resources: [{ ...oil, usedBy: [...oil.usedBy, ...lamps.map((lamp) => lamp.ref)] }, honey] };
    others["/api/game/units"] = unitsAnswer;
    await openAt(`/cities?open=Resource_Oil&faction=${owl.key}`);
    expect(section("Use")).toContain(`1 unitBeacon, ${lantern.name}`);
    const [folded] = document.querySelectorAll("details");
    expect(wordsOf(folded)).toBe(`2 moreLamp 7, ${owl.name}Lamp 0, ${reed.name}`);

    await click(details().getByRole("button", { name: "Honey Press" }));
    expect(openRow()).toBe("Night Honey");
  });
});

describe("the plan", () => {
  const planned = () => JSON.parse(localStorage.getItem("plans") ?? "[]")[0]?.technologies;

  it("takes what unlocks an improvement, says its place in the row, and gives it back", async () => {
    answer = more(shrine);
    others["/api/game/technologies"] = technologies;
    await openAt(`/cities?faction=${lantern.key}`);
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens");

    await click(button("Moth Shrine"));
    await click(button("+ Add Ground Lens to plan"));
    expect(planned()).toEqual([{ key: "Tech_Lens", name: "Ground Lens" }]);
    // The row says its place already.
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens; Place 1 in your plan");
    expect(hasFact("Unlocked by")).toBe(false);
    expect(screen.getByRole("status")).toHaveTextContent("Ground Lens added at place 1");
    expect(button("Remove Ground Lens from plan")).toHaveFocus();

    await click(button("Close details"));
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens; Place 1 in your plan");
    await act(async () => userEvent.keyboard("{Control>}z{/Control}"));
    expect(planned()).toBeUndefined();
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens");
  });

  it("does not add what the faction starts with", async () => {
    answer = more(improvement("Knot Loft", [], { sources: [{ ...shrine.sources[0], from: { kind: "technology", key: "Tech_Rope", name: "Rope" } }] }));
    others["/api/game/technologies"] = technologies;
    await openAt(`/cities?faction=${reed.key}`);
    await click(button("Knot Loft"));
    expect(cell("Knot Loft", "Unlocked by")).toBe("Rope");
    expect(details().getByText("You start with it")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /to plan/ })).not.toBeInTheDocument();
  });

  it("asks for the technologies only where a plan is in use, and goes on without them", async () => {
    answer = more(shrine);
    const hasAsked = () => asked.includes("/api/game/technologies");
    const router = await openAt("/cities");
    await act(() => router.navigate(`/cities?faction=${lantern.key}`));
    await act(() => router.navigate("/cities?open=Improvement_Moth+Shrine"));
    expect(hasAsked()).toBe(false);
    await act(() => router.navigate(`/cities?faction=${lantern.key}&open=Improvement_Moth+Shrine`));
    expect(hasAsked()).toBe(true);
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens");
    expect(screen.queryByRole("button", { name: /to plan/ })).not.toBeInTheDocument();

    cleanup();
    forgetAll();
    asked = [];
    others["/api/game/technologies"] = technologies;
    const { key, name } = lantern;
    localStorage.setItem("plans", JSON.stringify([{ id: 1, name: "Mine", faction: { key, name }, technologies: [{ key: "Tech_Lens", name: "Ground Lens" }] }]));
    const later = await openAt(`/cities?view=resources&faction=${key}`);
    expect(hasAsked()).toBe(false);
    await act(() => later.navigate(`/cities?faction=${key}`));
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens; Place 1 in your plan");
  });
});

describe("what goes with what", () => {
  it("leads from an improvement to the Districts that its lines name, and back", async () => {
    const later = improvement("Reed Loft", [gives(8, "dust", "on Reed Torch", [torch])], { era: 5 });
    answer = more(shrine, later, reeds);
    await openAt(`/cities?open=${reeds.ref.key.replaceAll(" ", "+")}`);
    expect(fact("Districts")).toBe("Reed Torch");
    await click(details().getByRole("button", { name: "Reed Torch" }));
    expect(section("Improvements")).toBe(
      "Soup Kitchen Only Reed Folk Era 1+2 Copper on Reed Torch−15% Copper cost on Lamp Posts Districts" +
        "Reed Barn Era 2+4 dust on Reed TorchReed Loft Era 5+8 dust on Reed Torch",
    );
    // The list of Districts has no row for it.
    await click(details().getByRole("button", { name: "Reed Loft" }));
    expect(details().getByRole("heading", { level: 2, name: "Reed Loft" })).toBeInTheDocument();
  });

  it("names for a faction only what it can have", async () => {
    answer = more({ ...reeds, onlyFor: [owl] });
    const router = await openAt(`/cities?open=${torch.key}&faction=${reed.key}`);
    expect(section("Improvements")).not.toContain("Reed Barn");
    await act(() => router.navigate(`/cities?open=Improvement_Reed+Barn&faction=${owl.key}`));
    expect(hasFact("Districts")).toBe(false);
  });
});

describe("Adjacency", () => {
  /** Every cell with something in it: "Attic | Lamp Post | +1 Dust". */
  function cells() {
    const [titles, ...rows] = rowsOf(label());
    return rows.flatMap(([, name, ...values]) =>
      values.flatMap((value, index) => (value ? [[name, titles[index + 2], value].join(" | ")] : [])),
    );
  }

  it("is one grid of gains and losses, where every one counts it is copied with the word", async () => {
    answer = besideAPost;
    await openAt("/cities?view=neighbours");
    expect(cells()).toEqual([
      "Attic | Lamp Post or Reed Torch | +1 Dust",
      "Lamp Post | Lamp Post or Reed Torch | −2 Food",
      "Lamp Post | Bog | +1 Food each",
      "Reed Torch; Only Reed Folk | Pond or Deep Pond | +3 Food each",
    ]);
    // Seen it is only bold, and the foot says what that means.
    expect(within(table()).getByText("+1", { selector: "strong" })).toBeInTheDocument();
    expect(within(table()).queryByText("−2", { selector: "strong" })).not.toBeInTheDocument();
    expect(screen.getByText("Bold").closest("p")).toHaveTextContent("Bold: each one counts. Otherwise only the first.");
  });

  it("names no neighbours that no faction has together, nor another of what an empire has once", async () => {
    onPhone();
    answer = { ...besideAPost, districts: [attic, { ...post, building: { ...post.building, limit: "onePerEmpire" } }, reedTorch] };
    const beside = { ...post.adjacency[1], beside: [{ name: "Lamp Post", districts: [torch, post.building.ref, attic.building.ref] }] };
    answer.districts[1].adjacency = [beside];
    await openAt(`/cities?view=neighbours&district=${post.building.ref.key}`);
    expect(cells()).toEqual(["Attic | Adjacency | −2 Food"]);
  });

  describe("a neighbour that counts from a higher level on", () => {
    beforeEach(() => {
      const beside = [{ name: "District - Level 2 or 3", fromLevel: 2, districts: [post.building.ref, torch] }];
      answer = {
        ...backendAnswer,
        districts: [
          { ...attic, adjacency: [{ ...post.adjacency[0], beside }] },
          { ...post, adjacency: [] },
          { ...reedTorch, adjacency: [] },
        ],
      };
    });

    it("is one column with the words of the game", async () => {
      await openAt("/cities?view=neighbours");
      expect(cells()).toEqual(["Attic | District - Level 2 or 3 | +1 Food each"]);
    });

    it("says at the Districts that get there what they give then, and nothing at the others", async () => {
      onPhone();
      const router = await openAt(`/cities?view=neighbours&district=${post.building.ref.key}`);
      expect(cells()).toEqual(["Attic | Effect on neighbor | +1 Food each from level 2"]);
      await act(() => router.navigate(`/cities?view=neighbours&district=${torch.key}`));
      expect(screen.getByText("No adjacency")).toBeInTheDocument();
      await act(() => router.navigate("/cities?open=District_Post"));
      expect(section("Effect on neighbors")).toBe("Each one countsAttic +1 Food from level 2");
    });
  });

  it("has only what the chosen faction can build, by its own names", async () => {
    answer = besideAPost;
    await openAt("/cities?view=neighbours");
    expect(title()).toBe("All 3 Districts");
    await click(filter("Faction", reed.name));
    expect(cells()).toEqual(["Attic | Reed Torch | +1 Dust", "Reed Torch; Only Reed Folk | Pond or Deep Pond | +3 Food each"]);
    expect(title()).toBe("2 Districts");
  });

  it("names the Districts without adjacency", async () => {
    await openAt("/cities?view=neighbours");
    expect(screen.getByText("No adjacency: Attic.")).toBeInTheDocument();
  });

  it("opens a District in the grid", async () => {
    answer = besideAPost;
    const router = await openAt("/cities?view=neighbours");
    button("Lamp Post").focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(section("Levels")).toBeTruthy();
    expect(router.state.location.search).toBe(`?view=neighbours&open=${post.building.ref.key}`);
  });

  it("shows one District at a time on a phone: what it gets, and what it gives", async () => {
    answer = besideAPost;
    onPhone();
    const router = await openAt(`/cities?view=neighbours&faction=${lantern.key}`);
    expect(cells()).toEqual(["Lamp Post | Adjacency | +1 Dust"]);
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "District" }), "Lamp Post"));
    expect(cells()).toEqual([
      "Attic | Effect on neighbor | +1 Dust",
      "Lamp Post | Adjacency | −2 Food",
      "Lamp Post | Effect on neighbor | −2 Food",
      "Bog | Adjacency | +1 Food each",
    ]);
    expect(router.state.location.search).toBe(`?view=neighbours&faction=${lantern.key}&district=${post.building.ref.key}`);
  });

  it("shows the same District to somebody who gets the address", async () => {
    onPhone();
    await openAt(`/cities?view=neighbours&district=${attic.building.ref.key}`);
    expect(screen.getByRole("combobox", { name: "District" })).toHaveDisplayValue("Attic");
    expect(screen.getByText("No adjacency")).toBeInTheDocument();
  });
});

describe("the details", () => {
  it("are closed until a name is pressed", async () => {
    answer = more(shrine);
    const router = await openAt("/cities");
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();

    await click(button("Moth Shrine"));
    expect(router.state.location.search).toBe("?open=Improvement_Moth+Shrine");
    // The row says them. Of its price it has only the sign, whose name a finger cannot ask for.
    expect(["Unlocked by", "Faction", "Price", "Limit"].filter(hasFact)).toEqual(["Price"]);

    await click(button("Close details"));
    expect(screen.queryByRole("region", { name: /details$/ })).not.toBeInTheDocument();
    expect(button("Moth Shrine")).toHaveFocus();
  });

  it("say how an improvement is unlocked where the row has no room for all of it", async () => {
    const [source] = shrine.sources;
    answer = more({ ...shrine, sources: [{ ...source, onlyFor: [reed] }, { ...source, era: 3, onlyFor: [lantern] }] });
    await openAt("/cities?open=Improvement_Moth+Shrine");
    expect(cell("Moth Shrine", "Unlocked by")).toBe("Ground Lens");
    expect(fact("Unlocked by")).toBe("Technology: Ground Lens, Era 2, only for the Reed FolkTechnology: Ground Lens, Era 3, only for the Lantern Guild");
    cleanup();
    forgetAll();

    // A phone says only the Era in the row.
    onPhone();
    answer = more(shrine);
    await openAt("/cities?open=Improvement_Moth+Shrine");
    expect(fact("Unlocked by")).toBe("Technology: Ground Lens, Era 2");
  });

  it("say who cannot have an improvement only where the row does not, which leads to them", async () => {
    const router = await openAt("/cities?open=Improvement_Perch");
    expect(within(rowAbove() as HTMLElement).getByRole("link", { name: reed.name })).toBeInTheDocument();
    expect(hasFact("Faction")).toBe(false);
    await act(() => router.navigate(`/cities?open=Improvement_Perch&faction=${lantern.key}`));
    expect(fact("Faction")).toBe("All but Reed Folk");
  });

  it("have the values of the game's files once, under what a thing does", async () => {
    const [oil] = backendAnswer.resources;
    answer = { ...more({ ...shrine, inFiles: "values" }), resources: [{ ...oil, inFiles: "values" }] };
    for (const { ref } of [shrine, oil]) {
      await openAt(`/cities?open=${ref.key.replaceAll(" ", "+")}`);
      const values = details().getByText("Values in the game's files");
      expect(values.compareDocumentPosition(details().getByText("Copy the key"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      cleanup();
    }
  });

  it("have the icon of a thing only over its name where no row above has it", async () => {
    const key = "DistrictImprovement_Industry_04";
    answer = more(improvement("Kiln", [gives(2, "industry")], { ref: { kind: "improvement", key, name: "Kiln" } }));
    const signs = () => [...screen.getByRole("region", { name: "Improvement details" }).querySelectorAll<HTMLElement>("i")].map((icon) => icon.style.getPropertyValue("--icon"));
    const its = expect.stringContaining(key);
    await openAt(`/cities?open=${key}`);
    expect(signs()).not.toContainEqual(its);
    cleanup();
    await openAt(`/cities?open=${key}&q=nothing`);
    expect(signs()[0]).toEqual(its);
  });

  it("lead from a building to the version of a faction, and back", async () => {
    await openAt("/cities?open=Improvement_Soup");
    await click(within(details().getByText("Other versions").parentElement!).getByRole("button", { name: "Reed Folk" }));
    // It shares the row of the common one, so it says itself whose it is and what it gives.
    expect(details().getByRole("heading", { name: "Reed Folk" })).toBeInTheDocument();
    expect(details().getByText("+15% Soup", { exact: false })).toBeInTheDocument();
    expect(fact("Unlocked by")).toBe("From the start");
    await click(details().getByRole("button", { name: "The common version" }));
    expect(details().queryByRole("heading", { name: "Reed Folk" })).not.toBeInTheDocument();
    expect(hasFact("Unlocked by")).toBe(false);
  });

  it("show what is known of a thing that no list has", async () => {
    others["/api/game/things/Resource_Ash"] = {
      ref: { kind: "resource", key: "Resource_Ash", name: "Ash" },
      text: [{ text: "Nobody trades it." }],
      effects: [],
    };
    await openAt("/cities?open=Resource_Ash");
    expect(details().getByText("Nobody trades it.")).toBeInTheDocument();
  });

  it("open the first level for a link to a higher one, and keep the rest of the address", async () => {
    const soup = { kind: "improvement", key: "Improvement_Soup", name: "Soup Kitchen" };
    others["/api/game/things/Improvement_BigSoup"] = { ref: soup, page: soup, effects: [] };
    const router = await openAt("/cities?faction=Faction_Reed&open=Improvement_BigSoup");
    expect(router.state.location.search).toBe("?faction=Faction_Reed&open=Improvement_Soup");
    expect(details().getByRole("heading", { level: 2, name: "Soup Kitchen" })).toBeInTheDocument();
  });

  it("say so where an old address leads to nothing", async () => {
    await openAt("/cities?open=Improvement_Bakery");
    expect(details().getByText("Entry not found. Check the address, or search.")).toBeInTheDocument();
  });

  it("do not call a thing gone when its answer did not come", async () => {
    others["/api/game/things/Improvement_Bakery"] = 503;
    await openAt("/cities?open=Improvement_Bakery");
    expect(details().getByRole("alert")).toHaveTextContent("The entry could not be loaded. Try again");
    delete others["/api/game/things/Improvement_Bakery"];
    await click(details().getByRole("button", { name: "Try again" }));
    expect(details().getByText(/^Entry not found/)).toBeInTheDocument();
  });
});

describe("Approval, a page to read", () => {
  const takes = (words: string): EffectLine => ({ text: [{ text: words }], change: { how: "takes", of: ["approval"] } });
  const loss = (kind: Kind, name: string, words: string, key = name): ApprovalCause => ({ by: { kind, key, name }, lines: [takes(words)], onlyFor: [] });
  const gain = (kind: Kind, name: string, words: string, rest: Partial<ApprovalCause> = {}) => ({ ...loss(kind, name, words), ...rest });
  const raises = (words: string): EffectLine => ({ text: [{ text: words }], change: { how: "gives", of: ["approval"] } });
  const fromTrait = (key: string, name: string, trait: string, ...lines: string[]) => ({
    faction: { kind: "majorFaction" as const, key, name },
    trait: { kind: "trait" as const, key: trait, name: trait },
    lines: lines.map(raises),
  });
  const all: Approval = {
    ...approval,
    technologies: [
      { by: { kind: "technology", key: "Tech_Lens", name: "Ground Lens" }, era: 2, lowestPrice: 1200, lines: [raises("+20 Approval on Attic")], onlyFor: [] },
      { by: { kind: "technology", key: "Tech_Reed", name: "Reed Song" }, era: 1, lowestPrice: 90, lines: [raises("+10 Approval")], onlyFor: [reed] },
    ],
    gains: [
      gain("councilorEffect", "Lullaby", "+40 Approval on Attic", { onlyFor: [owl, reed] }),
      gain("population", "Moths", "+9 Approval", { needs: { at: "15", exceptions: [{ at: "10", factions: [owl] }] } }),
      gain("status", "Long Nap", "+5 Approval"),
      { ...gain("status", "Long Nap", "+5 Approval"), by: { kind: "status", key: "Nap_2", name: "Long Nap" } },
    ],
    losses: [
      loss("improvement", "Moth Shrine", "-2 Approval on Bakers", shrine.ref.key),
      loss("population", "Moths", "-3 Approval on Poets"),
      loss("population", "Toads", "-3 Approval on Poets"),
      { ...loss("status", "Lost Reeds", "-90 Approval"), onlyFor: [reed] },
      loss("status", "Locked Out", "-80 Approval"),
      { ...loss("status", "Rust", ""), lines: [] },
    ],
    givenByEvents: [{ turns: 5, amounts: [2, 7] }],
    takenByEvents: [{ turns: 5, amounts: [-1, -4] }],
    fromFactions: [
      fromTrait("Faction_Lantern", "Lantern Guild", "Lamps", "+4 Approval on Lamps"),
      fromTrait("Faction_Owl", "Owl Court", "Lamps", "+4 Approval on Lamps"),
      fromTrait("Faction_Reed", "Reed Folk", "Reeds", "Adds to Reeds:", "+1 Approval"),
    ],
  };
  const at = "/cities?view=approval";
  const table = (name: string) => within(screen.getByRole("table", { name }));
  /** The words of each row, cell by cell. */
  const rowsIn = (name: string) =>
    table(name)
      .getAllByRole("row")
      .slice(1)
      .map((row) => [...row.children].map(wordsOf));
  const rowIn = (name: string, first: string) => rowsIn(name).find(([its]) => its?.startsWith(first));
  /** Folded, with how many there are. */
  const list = (title: string) => screen.getByText(title, { selector: "summary" }).parentElement!;

  beforeEach(() => {
    others["/api/game/approval"] = all;
    const [withPost, ...rest] = besideAPost.districts;
    const adjacency = withPost.adjacency.map((one) => ({ ...one, of: "approval" as const, amount: -6 }));
    answer = { ...more(shrine), districts: [{ ...withPost, adjacency }, ...rest] };
  });

  it("is one press away from every list, and leads to its parts", async () => {
    const router = await openAt(`/cities?helps=dust&faction=${owl.key}`);
    await click(tabs().getByRole("link", { name: "Approval" }));
    expect(title()).toBe("Approval");
    expect(tabs().getByRole("link", { name: "Approval" })).toHaveFocus();
    await click(within(screen.getByRole("navigation", { name: "On this page" })).getByRole("link", { name: "City Cap" }));
    expect(router.state.location.hash).toBe("#too-many-cities");
    expect(screen.getByRole("heading", { level: 2, name: "City Cap" })).toHaveFocus();
  });

  it("says what each level does, and what follows if it stays at the lowest", async () => {
    await openAt(at);
    expect(rowsIn("Levels")).toEqual([
      ["Grumpy", "0 to below 20", "−10% Food, Industry", "−5% Dust"],
      ["Yawning", "20 to below 70", "No change", "No change"],
      ["Humming", "70 to 90", "+25% Food, Industry", "+8% Dust, Influence"],
    ]);
    expect(screen.getByText(/^Only the limits/)).toHaveTextContent(
      "Only the limits 20 and 70 count. Points in between change nothing in that City, but they raise the average.",
    );
    expect(screen.getByText(/Rebel Armies/)).toHaveTextContent(
      "In a City that is Grumpy, Rebel Armies appear (interval not known) and use up Population.",
    );
    expect(screen.getByText(/^When the average/)).toHaveTextContent(
      "When the average of all Cities is Grumpy for 6 turns at Normal speed, all Councilors lose their seats, all Decrees end," +
        " and every City has −30% Food, Science for 3 turns, then +45 Approval for 8 turns.",
    );
  });

  it("says why it falls, and what a player can do about it", async () => {
    await openAt(at);
    expect(screen.getByText(/^Every City starts with/)).toHaveTextContent(
      "Every City starts with 35 Approval. With 4 Bakers and nothing that raises it: 35 − 16 = 19, Grumpy.",
    );
    expect(rowsIn("Losses")).toEqual([
      [
        "Bakers",
        "−4 eachOwl Court: −2 more for each Night Owls",
        "Move one to the Poets: +4 Approval, +3 Science, −5 FoodOwl Court: +4 Approval (+6 for each Night Owls), +3 Science, −2 Dust",
      ],
      ["Sofa Guests", "−7 each", "Only when all other slots are full"],
      [
        "OverexpansionCities above your City CapOccupied Cities count too",
        "−12 in every City and Camp for the first−25 more for each further one",
        "Attach a Territory instead of founding a City",
      ],
      ["Atticbeside Lamp Post", "−6", ""],
      ["Tile beside a River or LakeOnly Reed Folk", "No Approval, no yields", ""],
      ["Lost Reeds", "−90 Approval", ""],
      ["Events", "−1 or −4 for 5 turns", ""],
      ["War Fatigue, lack of Dust", "Not known", ""],
    ]);
    expect(screen.getByText(/^Poets cost no Approval/)).toHaveTextContent("A move needs a free slot.");
  });

  it("says how many Cities cost nothing", async () => {
    await openAt(at);
    expect(rowsIn("City Cap")).toEqual([
      ["At the start", "2"],
      ["Era 2 and 3", "+1 each"],
      ["First LightDeed of Tidefall 1: Be the first to light 12 Beacons.", "+1"],
      ["The Reed Folk", "2, fixed"],
      ["The Lantern Guild", "No limit with Oil Level at 4 Jars"],
      ["The Lantern Guild", "−1, and each City can attach 1 Territory more"],
    ]);
  });

  it("counts for a chosen faction with what its people give, and says nothing of the others", async () => {
    await openAt("/cities?view=approval&faction=Faction_Owl");
    expect(rowIn("Losses", "Bakers")).toEqual([
      "Bakers",
      "−4 each−2 more for each Night Owls",
      "Move one to the Poets: +4 Approval (+6 for each Night Owls), +3 Science, −2 Dust",
    ]);
    // The example counts with people who cost less than their own.
    expect(screen.queryByText(/nothing that raises it/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Reed Folk$/, { selector: "small, strong" })).not.toBeInTheDocument();
  });

  it("is read for another faction with one press, and says nothing that this one cannot have", async () => {
    const router = await openAt("/cities?view=approval&faction=Faction_Owl");
    expect(rowIn("Losses", "Locked Out")).toBeDefined();
    expect(rowIn("Gains", "Reed Song")).toBeUndefined();
    expect(wordsOf(list("Councilors (1)"))).toBe("Councilors (1)+40 Approval on Attic: Lullaby");
    expect(wordsOf(list("Populations (1)"))).toBe("Populations (1)+9 Approval: Moths (10 in the empire)");
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), "Reed Folk"));
    expect(router.state.location.search).toBe("?view=approval&faction=Faction_Reed");
    expect(rowIn("Losses", "Lost Reeds")).toBeDefined();
    expect(rowIn("Gains", "Reeds")?.slice(0, 2)).toEqual(["ReedsTrait", "Adds to Reeds:+1 Approval"]);
    expect(rowIn("Gains", "Lamps")).toBeUndefined();
    // Whatever would add to it changes nothing for them.
    expect(rowsIn("City Cap")).toEqual([["The Reed Folk", "2, fixed"]]);
  });

  it("stands what comes after the chosen Era apart, and never puts Science among prices in Industry", async () => {
    answer = { ...more(improvement("Bath House", [gives(8, "approval")]), improvement("Cheap Bench", [gives(1, "approval")], { era: 1, sources: [], costs: [{ ...shrine.costs[0], amount: 90 }] })) };
    const router = await openAt(`${at}&faction=Faction_Reed`);
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Era" }), "By Era 1"));
    expect(router.state.location.search).toContain("era=1");
    const names = () => rowsIn("Gains").map(([name]) => name);
    expect(names()).toEqual(["By Era 1 3", "Cheap Bench", "Reed SongTechnology", "ReedsTrait", "From Era 2 on 2", "Bath House", "Ground LensTechnology"]);
    await click(table("Gains").getByRole("button", { name: /^Price/ }));
    expect(names()).toEqual([
      ...["By Era 1 1", "Cheap Bench", "By Era 1, other costs 2", "Reed SongTechnology", "ReedsTrait"],
      ...["From Era 2 on 1", "Bath House", "From Era 2 on, other costs 1", "Ground LensTechnology"],
    ]);
    expect(rowIn("Gains", "Ground Lens")).toEqual(["Ground LensTechnology", "+20 Approval on Attic", "from 1,200 Science", "", "2", ""]);
  });

  it("gives a trait that is about a District the row and the price of the District", async () => {
    const [first, ...rest] = answer.districts;
    const line = { ...raises("+4 Approval on Lamps"), districts: [] };
    answer = { ...answer, districts: [{ ...first, traits: [{ faction: lantern, lines: [line], general: [] }] }, ...rest] };
    await openAt(`${at}&faction=Faction_Lantern`);
    expect(rowIn("Gains", first.building.ref.name)?.slice(0, 3)).toEqual([expect.stringMatching(/Trait Lamps$/), expect.stringContaining("+4 Approval on Lamps"), expect.anything()]);
    expect(rowIn("Gains", "Lamps")).toBeUndefined();
  });

  it("says of a trait what has to be built before it gives anything, and never that it does so from the start", async () => {
    const term = (name: string) => ({ kind: "term" as const, key: name, name });
    const hut = { thing: term("Hut"), price: { amount: 50, rises: true, currency: term("Copper") }, turns: 1 };
    const hall = { thing: term("Hall"), price: { amount: 5, rises: false, currency: term("Wax") }, turns: 2 };
    const opener = { kind: "technology" as const, key: "Tech_Rope", name: "Rope" };
    const about = fromTrait("Faction_Owl", "Owl Court", "Old Books", "+5 Approval on Hall");
    const unknown = { ...fromTrait("Faction_Owl", "Owl Court", "Lost Books", "+6 Approval on Hall"), first: { stages: [] } };
    others["/api/game/approval"] = { ...all, fromFactions: [{ ...about, first: { stages: [hut, hall], opener, era: 2 } }, unknown] } satisfies Approval;
    await openAt(`${at}&faction=Faction_Owl`);
    expect(rowIn("Gains", "Old Books")).toEqual(["Old BooksTrait", "+5 Approval on Hall", "Hut from 50 CopperHall 5 Wax in 2 turns", "Rope", "2", ""]);
    expect(rowIn("Gains", "Lost Books")).toEqual(["Lost BooksTrait", "+6 Approval on Hall", "Not known", "Not known", "", ""]);
    expect(screen.queryByText("From the start")).not.toBeInTheDocument();
  });

  it("has a row for what an empire does when it wants to, with its price in each stance", async () => {
    const quest = (name: string) => ({ kind: "quest" as const, key: name, name });
    const price = (amount: number) => ({ amount, rises: true, currency: { kind: "term" as const, key: "GameScience", name: "Science" } });
    const nap: Approval["fromActions"][number] = {
      faction: { kind: "majorFaction", key: owl.key, name: owl.name },
      action: { kind: "factionAction", key: "Act_Nap", name: "Great Nap" },
      inOneCity: true,
      turns: 10,
      stances: [
        { name: "Calm", quest: quest("Dusk"), price: price(100) },
        { name: "Loud", quest: quest("Dawn"), price: price(200) },
      ],
      gains: [
        { stances: [], later: false, line: raises("+5 Approval") },
        { stances: ["Loud"], later: false, turns: 1, line: raises("+1 Approval per Moth") },
        { stances: ["Calm", "Loud"], later: true, line: raises("+9 Approval") },
      ],
    };
    others["/api/game/approval"] = { ...all, fromActions: [nap] } satisfies Approval;
    const router = await openAt(`${at}&faction=Faction_Owl`);
    expect(rowIn("Gains", "Great Nap")).toEqual([
      expect.stringMatching(/^Great NapAction/),
      "+5 ApprovalLoud Stance: +1 Approval per Moth, 1 turnCalm or Loud Stance, later: +9 Approval",
      "from 100 ScienceLoud 200",
      "Quest Dusk",
      "",
      "One Cityat least 10 turns",
    ]);
    await act(() => router.navigate(`${at}&faction=Faction_Reed`));
    expect(rowIn("Gains", "Great Nap")).toBeUndefined();
    // Without a time of its own it lasts as long as what follows from it, which its effect does not repeat.
    const { turns: _, ...hum } = { ...nap, action: { ...nap.action, name: "Hum" }, inOneCity: false, gains: [{ ...nap.gains[1], turns: 7 }] };
    others["/api/game/approval"] = { ...all, fromActions: [hum] } satisfies Approval;
    cleanup();
    forgetAll();
    await openAt(`${at}&faction=Faction_Owl`);
    const row = rowIn("Gains", "Hum")!;
    expect([row[1], row.at(-1)]).toEqual(["Loud Stance: +1 Approval per Moth", "7 turns"]);
  });

  it("says of a Resource Booster which extractor gives the resource and how long it lasts, but no Era", async () => {
    const honey = answer.resources.find(({ extractor }) => extractor)!;
    answer = { ...answer, resources: [{ ...honey, booster: [raises("+15 Approval on City")] }] };
    await openAt(at);
    const row = rowIn("Gains", honey.ref.name)!;
    expect(row.slice(3)).toEqual([honey.extractor!.ref.name, "not fixed", `${answer.resourceRules.booster!.turns} turns`]);
  });

  it("folds all that costs Approval, with how many there are", async () => {
    await openAt(at);
    expect(screen.getByRole("link", { name: "Toads" })).not.toBeVisible();
    await click(screen.getByText("Populations (2)"));
    expect(screen.getByRole("link", { name: "Toads" })).toBeVisible();
    expect(wordsOf(list("Populations (2)"))).toBe("Populations (2)−3 Approval on Poets: Moths, Toads");
    expect(wordsOf(list("Statuses (2)"))).toBe("Statuses (2)−80 Approval: Locked OutNo fixed amount: Rust");
    // The table says the worst one. Two of one name that do the same are one to a player.
    expect(wordsOf(list("Statuses (1)"))).toBe("Statuses (1)+5 Approval: Long Nap");
    expect(wordsOf(list("Events"))).toBe("Events+2 or +7 Approval for 5 turns");
    expect(wordsOf(list("Populations (1)"))).toBe("Populations (1)+9 Approval: Moths (15 in the empire, 10 for the Owl Court)");
    const takes = list("Improvements (1)");
    expect(wordsOf(takes)).toMatch(/Moth Shrine \(Era 2\): ./);
    expect(within(takes).getByRole("link", { hidden: true })).toHaveAttribute("href", "/cities?open=Improvement_Moth+Shrine");
  });

  it("lists what raises it whatever another list was searched for, and opens a row in its place", async () => {
    answer = more(shrine, improvement("Bath House", [gives(3, "dust"), gives(8, "approval")]));
    const router = await openAt(`${at}&q=nothing+like+this&era=1`);
    const gains = table("Gains");
    expect(rowsIn("Gains").map(([name]) => name)).toEqual([
      ...["By Era 1 4", "Reed SongTechnology, only for the Reed Folk", "LampsTrait of the Lantern Guild", "LampsTrait of the Owl Court", "ReedsTrait of the Reed Folk"],
      ...["From Era 2 on 2", "Bath House", "Ground LensTechnology"],
    ]);
    expect(rowIn("Gains", "Bath House")?.[1]).toMatch(/^\+8 approval ?\+3 dust$/);
    expect(gains.getByRole("link", { name: "Reeds" })).toHaveAttribute("href", expect.stringContaining("Reeds"));
    await click(gains.getByRole("button", { name: "Bath House" }));
    expect(router.state.location.search).toContain("open=Improvement_Bath+House");
    expect(details().getByRole("button", { name: "Copy the key" })).toBeInTheDocument();
  });

  it("leaves out what is not known, and never says a wrong number", async () => {
    const cityCap = { start: null, first: null, further: null, changes: [] };
    const none = { steps: [], vocations: [], technologies: [], gains: [], losses: [], givenByEvents: [], takenByEvents: [], fromFactions: [], fromActions: [], noneByWater: [], ofTheirTile: [] };
    others["/api/game/approval"] = { ...none, start: null, cityCap, overthrow: null } satisfies Approval;
    await openAt(at);
    expect(rowsIn("Losses")).toEqual([
      ["OverexpansionCities above your City CapOccupied Cities count too", "Not known", "Attach a Territory instead of founding a City"],
      ["Atticbeside Lamp Post", "−6", ""],
      ["War Fatigue, lack of Dust", "Not known", ""],
    ]);
    expect(rowsIn("City Cap")).toEqual([]);
    expect(screen.getByRole("region", { name: "City Cap" })).toHaveTextContent("Not known");
    expect(screen.queryByText(/null|undefined|NaN|starts with/)).not.toBeInTheDocument();
  });

  it("says when its answer did not come, and tries again", async () => {
    others["/api/game/approval"] = 503;
    await openAt(at);
    expect(title()).toBe("Approval");
    others["/api/game/approval"] = all;
    await click(button("Try again"));
    expect(screen.getByText(/^Every City starts with 35 Approval/)).toBeInTheDocument();
  });
});
