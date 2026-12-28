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
import type { Approval, EffectLine, Kind, Source, YieldKind } from "@/game/types";
import CitiesPage from "./CitiesPage";
import neighbourStyles from "./NeighbourGrid.module.css";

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
const table = () => screen.getByRole("table", { name: /^(Improvements|Districts|Resources)$/ });
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ").replaceAll("  ", " ");
const onPhone = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
/** Every line of the table as a reader sees it: headings, and the rows under them. */
const lines = () => within(table()).getAllByRole("row").slice(1).map(wordsOf);
const row = (name: string) => wordsOf(within(table()).getByRole("button", { name }).closest("tr")!);
const count = () => document.querySelector("main [aria-live]")?.textContent;
const inspector = () => within(screen.getByRole("complementary", { name: /^(Improvement|District|Resource|City) inspector$/ }));
const section = (title: string) => wordsOf(inspector().getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

describe("the list of improvements", () => {
  it("has the Eras under each other, and one row for a building and the version of one faction", async () => {
    await openAt("/cities");
    expect(lines()).toEqual([
      "Era 1 1",
      "Soup Kitchen−1 Supper eaten · +2 Songs" +
        "Reed Folk: +15% Soup in this City · +2 Copper on Reed Torch · +1 Night Honey on Empire · −15% Copper cost on Lamp Posts Districts" +
        " instead of −1 Supper eaten · +2 Songs" +
        "80 LabourUnlocked by Rope",
      "With a Population 1",
      "Long PerchOne per Empire · Not for the Reed Folk2 Drifters, once65 LabourUnlocked by Night Owls Population",
    ]);
    // The version stands in the row of the other one.
    expect(count()).toBe("2 improvements");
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
    expect(row("Moth Shrine")).toMatch(/Unlocked by Quest Lights Out, if you answer Sleep, Quest Lights Out, if you answer Read$/);
  });

  it("shows a faction only its own version", async () => {
    await openAt(`/cities?faction=${reed.key}`);
    expect(row("Soup Kitchen")).toBe(
      "Soup Kitchen+15% Soup in this City · +2 Copper on Reed Torch · +1 Night Honey on Empire and 1 moreNo priceFrom the start",
    );
    expect(within(table()).getByRole("img", { name: "Only Reed Folk" })).toBeInTheDocument();
    expect(lines().at(-1)).toBe("1 more need a foreign Population");
  });

  it("says on a phone in words what only that faction has, because nobody can point at a colour there", async () => {
    onPhone();
    await openAt(`/cities?faction=${reed.key}`);
    expect(row("Soup Kitchen")).toMatch(/^Soup KitchenOnly Reed Folk/);
    expect(within(table()).queryByRole("img", { name: "Only Reed Folk" })).not.toBeInTheDocument();
  });

  it("starts with the newest Era of those that are asked for", async () => {
    answer = more(shrine);
    await openAt(`/cities?faction=${lantern.key}&era=2`);
    expect(lines().filter((line) => line?.startsWith("Era"))).toEqual(["Era 2 1", "Era 1 1"]);
    expect(count()).toBe("3 improvements, 1 with no fixed Era");
  });

  it("looks for words also outside the faction, and says so", async () => {
    await openAt(`/cities?faction=${lantern.key}&q=honey`);
    // The other one is for the plan.
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("honey: not for the Lantern Guild, shown from all improvements");
    // Once is enough. How others unlock it is of no use to this faction.
    expect(row("Soup Kitchen").match(/Lantern Guild/g)).toHaveLength(1);
    expect(row("Soup Kitchen")).toContain("Not for the Lantern Guild");
    await click(button("Soup Kitchen"));
    expect(inspector().getAllByText(/Not for the Lantern Guild/)).toHaveLength(1);
    expect(inspector().queryByRole("heading", { name: "Unlocked by" })).not.toBeInTheDocument();
  });
});

describe("a search", () => {
  it("says in the tabs how much each list has, and leads to the one that has it", async () => {
    const router = await openAt("/cities");
    await act(async () => userEvent.type(screen.getByRole("searchbox"), "tall lamp"));
    const tabs = within(screen.getByRole("navigation", { name: "What a City can build" }));
    expect(tabs.getAllByRole("link").map(wordsOf)).toEqual(["Improvements (0)", "Districts (1)", "Neighbours", "Resources (0)"]);
    expect(screen.getByText('No improvement matches "tall lamp".')).toBeInTheDocument();
    await click(screen.getByRole("link", { name: "1 District does." }));
    expect(router.state.location.search).toBe("?q=tall+lamp&view=districts");
    expect(button("Lamp Post")).toBeInTheDocument();
    expect(screen.getByText("1 of 3 Districts")).toHaveFocus();
  });

  it("counts what stands in the list, on its tab and outside the filters too", async () => {
    const router = await openAt(`/cities?faction=${reed.key}&q=night`);
    const tab = () => wordsOf(screen.getByRole("navigation", { name: "What a City can build" }).querySelector("a")!);
    expect(count()).toBe("1 of 2 improvements");
    expect(tab()).toBe("Improvements (1)");
    await click(button("Show the 1 outside these filters"));
    expect(count()).toBe("2 improvements");
    expect(tab()).toBe("Improvements (2)");
    // The version of the Reed Folk would stand in the same row.
    await act(() => router.navigate(`/cities?faction=${owl.key}&q=soup`));
    expect(count()).toBe("1 of 2 improvements");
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

describe("Helps with", () => {
  it("shows what gives a yield: always and most first, then what depends on something, then what only saves", async () => {
    answer = more(shrine, vault, arcade, improvement("Moth Trap", [], { saves: ["dust"] }));
    await openAt("/cities");
    await click(button("Dust"));
    expect(button("Dust")).toHaveAttribute("aria-pressed", "true");
    expect(lines().map((line) => line?.replace(/1,200.*|from 40.*|No price.*/, ""))).toEqual([
      "Era 1 1",
      expect.stringMatching(/^Soup KitchenOnly Reed Folk\+2 Copper on Reed Torch · −15% Copper cost on Lamp Posts Districts · \+15% Soup/),
      "Era 2 3",
      "Wax Vault+9 dust · +1 food",
      "Moth Shrine+5 dust · +2 industry",
      "Arcade+30 dust per War",
      "Districts 2",
      expect.stringMatching(/^Lamp Post.*\+4 Copper per Level/),
      "AtticStays at level 1+2 Copper per Moth",
      "Saves Dust 1",
      "Moth TrapNothing",
    ]);
    await click(button("Dust"));
    expect(count()).toBe("6 improvements");
  });

  it("leaves out what a faction has no use for, and what needs Districts it cannot have", async () => {
    answer = more(vault, reeds);
    await openAt(`/cities?faction=${owl.key}`);
    expect(screen.queryByRole("button", { name: "Food" })).not.toBeInTheDocument();
    expect(row("Wax Vault")).toMatch(/^Wax Vault\+9 dust1,200/);
    expect(row("Reed Barn")).toMatch(/^Reed BarnNothing for the Owl Court/);
    await click(button("Dust"));
    expect(count()).toBe("1 of 4 improvements");

    await click(button("Wax Vault"));
    expect(section("Gives")).toBe("+9 dust+1 foodof no use to the Owl Court");
  });

  it("does not say again of a line what holds for the whole improvement", async () => {
    answer = more({ ...vault, onlyFor: [lantern, reed] });
    await openAt(`/cities?faction=${owl.key}&open=${vault.ref.key}`);
    expect(inspector().getByText("Not for the Owl Court")).toBeInTheDocument();
    expect(section("Gives")).toBe("+9 dust+1 food");
  });

  it("says when nothing helps yet, and shows the later Eras", async () => {
    answer = { ...more(vault), districts: [] };
    await openAt(`/cities?faction=${lantern.key}&era=1&helps=dust`);
    expect(screen.getByText(/Nothing the Lantern Guild can have by Era 1 helps with Dust\./)).toBeInTheDocument();
    await click(button("Show later Eras"));
    expect(screen.getByText(/ of \d+ improvements/)).toHaveFocus();
    expect(row("Wax Vault")).toContain("+9 dust");
  });
});

describe("the list of Districts", () => {
  it("is one press away, and keeps the faction, the Era and what is asked for", async () => {
    const router = await openAt(`/cities?faction=${owl.key}&era=1&helps=dust&open=Improvement_Soup`);
    await click(screen.getByRole("link", { name: "Districts" }));
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
      faction: owl.key,
      era: "1",
      helps: "dust",
      view: "districts",
    });
    expect(count()).toBe("2 of 3 Districts");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("says in a row where a District can stand, what it gets from which neighbours, and what makes it dearer", async () => {
    await openAt("/cities?view=districts");
    expect(row("Lamp Post")).toBe(
      "Lamp PostBeside a wickOne per Territory · Era 2 for the Lantern Guild · Not for the Reed Folk" +
        "+4 Copper per Level · +10 Night Honey stock capacity on Empire · −10% Labour cost on Soup Kitchen" +
        "Neighbours: Each Bog +1 Food · Beside a Lamp Post −2 Food" +
        "from 40 Labour · Copper, by a rule+10 per Lamp Post, +3 per District" +
        "Unlocked by Rope, Ground Lens",
    );
    expect(row("Reed Torch")).toContain("In place of Lamp Post · Stays at level 1Nothing by itself");
    expect(row("Reed Torch")).toContain("6 Moths+3 per Reed Torch");
    // Nobody builds the Attic for what it gives, so it is the last of its Era.
    expect(lines().map((line) => line?.slice(0, 5))).toEqual(["Era 1", "Lamp ", "Attic", "No fi", "Reed "]);
    expect(row("Attic")).toContain("No priceA Hero builds it out of boxes.");
  });

  it("shows a faction its own Era, and its own way to unlock", async () => {
    await openAt(`/cities?view=districts&faction=${lantern.key}`);
    expect(lines().map((line) => line?.slice(0, 5))).toEqual(["Era 1", "Attic", "Era 2", "Lamp "]);
    expect(row("Lamp Post")).toMatch(/Unlocked by Ground Lens$/);
  });

  it("says once what a level needs, with what is different for the chosen faction", async () => {
    const [weight] = backendAnswer.levelWeights;
    answer = { ...backendAnswer, levelWeights: [...backendAnswer.levelWeights, { ...weight, name: torch.name, district: torch }] };
    await openAt("/cities?view=districts");
    await click(button("How Districts work"));
    const rule = () => wordsOf(button("How Districts work").parentElement!);
    expect(rule()).toContain("Reed Torch does not count.");
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), lantern.name));
    expect(rule()).toBe(
      "Level 2 with 3 Districts beside it, level 3 with 5How Districts workLevelsAttic counts as 4.Lamp Post counts as 2." +
        "PricesPrices count the Districts of the same City, but no Attic, Reed Torch or Town Hall.",
    );
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), owl.name));
    expect(rule()).toContain("Level 2 with 1 Reed Torch beside it, level 3 with 5How Districts workLevelsReed Torch: no fixed Era, 6 Moths.");
    expect(row("Lamp Post")).toContain("Level 2 not certain");
  });

  it("leaves out what a faction has no use for", async () => {
    await openAt(`/cities?view=districts&faction=${owl.key}`);
    expect(row("Lamp Post")).toContain("None");
    await click(button("Lamp Post"));
    expect(section("Gains from its neighbours")).toContain("Each Bog +1 Food · of no use to the Owl Court");
  });

  it("is searched for neighbours, special places and the names of levels too", async () => {
    await openAt("/cities?view=districts");
    for (const words of ["adjacent bog", "beside a wick", "tall"]) {
      await act(async () => userEvent.clear(screen.getByRole("searchbox")));
      await act(async () => userEvent.type(screen.getByRole("searchbox"), words));
      expect(row("Lamp Post")).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Attic" })).not.toBeInTheDocument();
    }
  });
});

describe("the inspector of a District", () => {
  it("is found by a link that names only the District", async () => {
    const router = await openAt("/cities?open=District_Post");
    expect(router.state.location.search).toBe("?open=District_Post&view=districts");
    expect(screen.getByRole("link", { name: "Districts" })).toHaveAttribute("aria-current", "page");
    expect(inspector().getByRole("heading", { name: "Lamp Post" })).toBeInTheDocument();
  });

  it("works out the price of the first three and what each level gives", async () => {
    await openAt(`/cities?open=District_Post&faction=${lantern.key}`);
    expect(inspector().getByText("1st 40 · 2nd 53 · 3rd 66, and 3 more for each other District")).toBeInTheDocument();
    const [head, dust] = within(inspector().getByRole("table")).getAllByRole("row").map(wordsOf);
    expect([head, dust]).toEqual(["Level 1Level 2Level 3", "Dust+4+8+12"]);
    expect(inspector().getByText(/^Level 2 with 3 Districts beside it · Tall Lamp Post/)).toBeInTheDocument();
  });

  it("says when a level is not certain, and gives no second price where an empire has only one", async () => {
    answer = { ...backendAnswer, districts: [attic, { ...post, building: { ...post.building, limit: "onePerEmpire" } }, reedTorch] };
    await openAt(`/cities?open=District_Post&faction=${owl.key}`);
    expect(inspector().getByText(/^Level 2 with 1 Reed Torch beside it.*: not certain, the game's data does not say it$/)).toBeInTheDocument();
    expect(inspector().getByText("+10 for each Lamp Post in the City")).toBeInTheDocument();
    expect(inspector().queryByText(/2nd/)).not.toBeInTheDocument();
  });

  it("turns the lines of its neighbours round, and leads to them", async () => {
    answer = besideAPost;
    await openAt("/cities?open=District_Torch");
    // The Lamp Post names it too, but no faction has both.
    expect(section("Gives to its neighbours")).toBe("Attic +1 Dust · A second Reed Torch adds nothing");
    await click(inspector().getByRole("button", { name: "Attic" }));
    expect(inspector().getByRole("heading", { name: "Attic" })).toBeInTheDocument();
  });

  it("names the Districts that reach a level with it beside them", async () => {
    const [level, ...rest] = post.levels;
    const needs = [
      { amount: 1, of: attic.building.ref, onlyFor: [owl] },
      { amount: 3, onlyFor: [lantern] },
    ];
    answer = { ...backendAnswer, districts: [attic, { ...post, levels: [{ ...level, needs }, ...rest] }, reedTorch] };
    const router = await openAt("/cities?open=District_HeroDen");
    expect(section("Gives to its neighbours")).toBe("Level 2 with 1 Attic beside it: Lamp Post");
    await act(() => router.navigate(`/cities?open=District_HeroDen&faction=${lantern.key}`));
    expect(inspector().queryByRole("heading", { name: "Gives to its neighbours" })).not.toBeInTheDocument();
  });

  it("says who cannot have it or its neighbours", async () => {
    await openAt("/cities?open=District_Post");
    expect(inspector().getByText("Not for the Reed Folk")).toBeInTheDocument();
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), reed.name));
    expect(section("Gives to its neighbours")).toMatch(/^Lamp Post −2 Food .*· not for the Reed Folk$/);
  });

  it("says once that it is not for the faction, and not of every line that it is of no use", async () => {
    const notForOwls = { ...post, building: { ...post.building, onlyFor: [lantern, reed] } };
    answer = { ...backendAnswer, districts: [attic, notForOwls, reedTorch] };
    await openAt(`/cities?open=District_Post&faction=${owl.key}`);
    expect(inspector().getByText("Not for the Owl Court")).toBeInTheDocument();
    expect(section("Gains from its neighbours")).toContain("Each Bog +1 Food");
    expect(inspector().queryByText(/of no use/)).not.toBeInTheDocument();
  });

  it("names the neighbour that the chosen faction has, and leads to it", async () => {
    answer = besideAPost;
    const router = await openAt("/cities?open=District_HeroDen");
    await click(inspector().getByRole("button", { name: "Lamp Post" }));
    expect(inspector().getByRole("heading", { name: "Lamp Post" })).toBeInTheDocument();

    await act(() => router.navigate(`/cities?open=District_HeroDen&faction=${reed.key}`));
    expect(section("Gains from its neighbours")).toBe("Beside a Reed Torch +1 Dust · A second Reed Torch adds nothing");
    await click(inspector().getByRole("button", { name: "Reed Torch" }));
    expect(inspector().getByRole("heading", { name: "Reed Torch" })).toBeInTheDocument();
  });

  it("has the rules for its place, also the one without words", async () => {
    await openAt("/cities?open=District_Post");
    expect(section("Where it can stand")).toBe(
      "Beside a wick2 more rulesNot in a Bog.One more rule, the game's data has no words for it",
    );
  });

  it("opens beside the improvements where they are asked for what helps", async () => {
    const router = await openAt("/cities?helps=dust");
    await click(button("Lamp Post"));
    expect(router.state.location.search).toBe("?helps=dust&open=District_Post");
    expect(row("Soup Kitchen")).toBeTruthy();
    expect(inspector().getByRole("heading", { name: "Lamp Post" })).toBeInTheDocument();
  });
});

describe("the list of resources", () => {
  it("says what each is for, what its Extractor costs and where its price starts", async () => {
    await openAt("/cities");
    await click(screen.getByRole("link", { name: "Resources" }));
    expect(lines()).toEqual([
      "Strategic 1 for units, improvements and Districts",
      "Lamp Oil1 unit · 1 ExtractorNot known",
      "Luxury 1",
      "Night Honey−1 Supper eaten · +2 SongsIts Extractor 25 Labour · 2 Lamp OilStarts at 50 Dust",
    ]);
    expect(count()).toBe("2 resources");
    await click(button("How resources work"));
    expect(screen.getByText(`${backendAnswer.resourceRules.booster} Its price changes with the game speed.`)).toBeVisible();
  });

  it("says once what a player pays and gets on the market", async () => {
    const [oil, honey] = backendAnswer.resources;
    answer = {
      ...backendAnswer,
      resources: [oil, { ...honey, booster: [gives(20, "dust").effect] }],
      resourceRules: { ...backendAnswer.resourceRules, buying: 3, selling: 0.5 },
    };
    const router = await openAt("/cities?view=resources&open=Resource_Honey");
    const rule = /You pay 3 times the Marketplace's price, and get half of it when you sell\./;
    expect(screen.getByText(rule)).toBeInTheDocument();
    // Beside another list nothing above says it.
    await act(() => router.navigate("/cities?helps=dust&open=Resource_Honey"));
    expect(screen.getByText(rule)).toBeInTheDocument();
    expect(section("Marketplace")).toMatch(rule);
  });

  it("says it again in a panel that covers the list", async () => {
    onPhone();
    await openAt("/cities?view=resources&open=Resource_Honey");
    const panel = within(screen.getByRole("dialog", { name: /^(Improvement|District|Resource|City) inspector$/ }));
    expect(panel.getByText(/^You pay 2 times the Marketplace's price/)).toBeInTheDocument();
  });

  it("counts for a faction only its own units, and says when it cannot tell whose they are", async () => {
    others["/api/game/units"] = unitsAnswer;
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(row("Lamp Oil")).toBe("Lamp Oil1 ExtractorNot known");

    await click(button(`Remove the filter ${owl.name}`));
    expect(row("Lamp Oil")).toBe("Lamp Oil1 unit · 1 ExtractorNot known");
  });

  it("counts a unit that belongs to no faction for each of them", async () => {
    const units = unitsAnswer.units.map((unit) => ({ ...unit, faction: undefined }));
    others["/api/game/units"] = { ...unitsAnswer, units };
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(row("Lamp Oil")).toBe("Lamp Oil1 unit · 1 ExtractorNot known");
  });

  it("goes on when the units cannot be loaded", async () => {
    await openAt(`/cities?view=resources&faction=${owl.key}`);
    expect(row("Lamp Oil")).toBe("Lamp Oil1 unit of all factions · 1 ExtractorNot known");
  });

  it("leaves those whose Resource Booster helps", async () => {
    const [oil, honey] = backendAnswer.resources;
    answer = { ...backendAnswer, resources: [oil, { ...honey, booster: [gives(20, "dust").effect] }] };
    await openAt("/cities?view=resources");
    await click(button("Dust"));
    expect(count()).toBe("1 of 2 resources");
    expect(row("Night Honey")).toContain("+20 dust");
  });

  it.each(["songs", "honey press", "soup kitchen"])("is searched for what a resource gives and for who makes it: %s", async (q) => {
    await openAt(`/cities?view=resources&q=${q}`);
    expect(count()).toBe("1 of 2 resources");
    expect(button("Night Honey")).toBeInTheDocument();
  });
});

describe("the inspector of a resource", () => {
  it("is found by a link that names only its Extractor, and leads on to who else makes it", async () => {
    const router = await openAt("/cities?open=Extractor_Honey");
    expect(router.state.location.search).toBe("?open=Resource_Honey&view=resources");
    expect(section("As a Resource Booster")).toContain("+2 Songs");
    expect(section("Who makes it")).toContain("Honey Press · 25 Labour · 2 Lamp Oil+1 Night Honey per Level");
    expect(section("Marketplace")).toContain("In stock02060Price of one50 Dust30 Dust22 Dust");
    expect(section("Marketplace")).toContain(backendAnswer.resources[1].marketPrice!.rule);

    // The list beside it stays.
    await click(inspector().getByRole("button", { name: "Soup Kitchen" }));
    expect(inspector().getByRole("heading", { name: "Soup Kitchen" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Resources" })).toBeInTheDocument();
    await click(button("← Back"));
    expect(inspector().getByRole("heading", { name: "Night Honey" })).toBeInTheDocument();
  });

  it("names whatever else gives it, and whose that is", async () => {
    const [oil, honey] = backendAnswer.resources;
    const hive = { ref: { kind: "technology" as const, key: "Tech_Hive", name: "Hive Mind" }, faction: owl, effects: [gives(1, "dust", "on City Hall").effect] };
    answer = { ...backendAnswer, resources: [oil, { ...honey, givenBy: [hive, ...honey.givenBy] }] };
    await openAt("/cities?open=Resource_Honey");
    expect(section("Who makes it")).toContain(`Hive Mind · ${owl.name}+1 dust on City Hall`);
    expect(inspector().getByRole("link", { name: "Hive Mind" })).toHaveAttribute("href", "/tech?open=Tech_Hive");
  });

  it("says what is paid with it: what the faction can have first, and only six of a kind at once", async () => {
    const [oil, honey] = backendAnswer.resources;
    const lamps = Array.from({ length: 8 }, (_, index) => improvement(`Lamp ${index}`, []));
    lamps[7].onlyFor = [owl];
    lamps[0].onlyFor = [reed];
    answer = { ...more(...lamps), resources: [{ ...oil, usedBy: [...oil.usedBy, ...lamps.map((lamp) => lamp.ref)] }, honey] };
    others["/api/game/units"] = unitsAnswer;
    await openAt(`/cities?open=Resource_Oil&faction=${owl.key}`);
    expect(section("Pays for")).toContain(`1 unitBeacon · ${lantern.name}`);
    const [folded] = document.querySelectorAll("details");
    expect(wordsOf(folded)).toBe(`2 moreLamp 7 · ${owl.name}Lamp 0 · ${reed.name}`);

    await click(inspector().getByRole("button", { name: "Honey Press" }));
    expect(inspector().getByRole("heading", { name: "Night Honey" })).toBeInTheDocument();
  });

  it("opens beside the improvements where they are asked for what helps", async () => {
    const [oil, honey] = backendAnswer.resources;
    answer = { ...backendAnswer, resources: [oil, { ...honey, booster: [gives(20, "dust").effect] }] };
    await openAt("/cities?helps=dust");
    await click(button("Night Honey"));
    expect(inspector().getByRole("heading", { name: "Night Honey" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Improvements" })).toBeInTheDocument();
  });
});

describe("the plan", () => {
  const planned = () => JSON.parse(localStorage.getItem("plans") ?? "[]")[0]?.technologies;

  it("takes what unlocks an improvement, says its place in the row, and gives it back", async () => {
    answer = more(shrine);
    others["/api/game/technologies"] = technologies;
    await openAt(`/cities?faction=${lantern.key}`);
    expect(row("Moth Shrine")).toMatch(/Unlocked by Ground Lens$/);

    await click(button("Moth Shrine"));
    await click(button("+ Add Ground Lens to plan"));
    expect(planned()).toEqual([{ key: "Tech_Lens", name: "Ground Lens" }]);
    expect(section("Unlocked by")).toContain("In your plan, place 1");
    expect(screen.getByRole("status")).toHaveTextContent("Ground Lens is place 1 of 1");
    expect(button("Remove Ground Lens from plan")).toHaveFocus();

    await click(button("Close inspector"));
    expect(row("Moth Shrine")).toMatch(/Unlocked by Ground Lens · place 1 in your plan$/);
    await click(button("Undo"));
    expect(planned()).toBeUndefined();
    expect(row("Moth Shrine")).toMatch(/Unlocked by Ground Lens$/);
  });

  it("does not add what the faction starts with", async () => {
    answer = more(improvement("Knot Loft", [], { sources: [{ ...shrine.sources[0], from: { kind: "technology", key: "Tech_Rope", name: "Rope" } }] }));
    others["/api/game/technologies"] = technologies;
    await openAt(`/cities?faction=${reed.key}`);
    await click(button("Knot Loft"));
    expect(section("Unlocked by")).toContain("you start with it");
    expect(screen.queryByRole("button", { name: /to plan/ })).not.toBeInTheDocument();
  });

  it("asks for the technologies only where a plan is in use", async () => {
    others["/api/game/technologies"] = technologies;
    answer = more(shrine);
    const hasAsked = () => asked.includes("/api/game/technologies");
    const router = await openAt("/cities");
    await act(() => router.navigate(`/cities?faction=${lantern.key}`));
    expect(hasAsked()).toBe(false);
    await act(() => router.navigate("/cities?open=Improvement_Moth+Shrine"));
    expect(hasAsked()).toBe(false);

    const { key, name } = lantern;
    localStorage.setItem("plans", JSON.stringify([{ id: 1, name: "Mine", faction: { key, name }, technologies: [{ key: "Tech_Lens", name: "Ground Lens" }] }]));
    cleanup();
    const later = await openAt(`/cities?view=resources&faction=${key}`);
    expect(hasAsked()).toBe(false);
    await act(() => later.navigate(`/cities?faction=${key}`));
    expect(hasAsked()).toBe(true);
    expect(row("Moth Shrine")).toMatch(/· place 1 in your plan$/);
  });

  it("needs a faction, and the page goes on without the technologies", async () => {
    answer = more(shrine);
    await openAt("/cities?open=Improvement_Moth+Shrine");
    expect(screen.queryByRole("button", { name: /to plan/ })).not.toBeInTheDocument();
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), lantern.name));
    expect(section("Unlocked by")).toBe("Technology: Ground Lens · Era 2");
  });
});

describe("what goes with what", () => {
  it("leads from an improvement to the Districts that its lines name, and back", async () => {
    const later = improvement("Reed Loft", [gives(8, "dust", "on Reed Torch", [torch])], { era: 5 });
    answer = more(shrine, later, reeds);
    await openAt(`/cities?open=${reeds.ref.key.replaceAll(" ", "+")}`);
    expect(section("Goes with")).toBe("Reed Torch");
    await click(inspector().getByRole("button", { name: "Reed Torch" }));
    expect(section("Improvements for it")).toBe(
      "Soup Kitchen +2 Copper on Reed Torch · −15% Copper cost on Lamp Posts Districts · Era 1Reed Barn +4 dust on Reed Torch · Era 2Reed Loft +8 dust on Reed Torch · Era 5",
    );
    await click(inspector().getByRole("button", { name: "Reed Loft" }));
    expect(inspector().getByRole("heading", { name: "Reed Loft" })).toBeInTheDocument();
  });

  it("names for a faction only what it can have", async () => {
    answer = more({ ...reeds, onlyFor: [owl] });
    await openAt(`/cities?open=${torch.key}&faction=${reed.key}`);
    expect(section("Improvements for it")).not.toContain("Reed Barn");
    await openAt(`/cities?open=Improvement_Reed+Barn&faction=${owl.key}`);
    expect(screen.queryByRole("heading", { name: "Goes with" })).not.toBeInTheDocument();
  });
});

describe("what stands beside a District", () => {
  const grid = () => screen.getByRole("table", { name: /beside/ });
  /** Every cell with something in it: "Attic | Lamp Post | +1 Dust". */
  function cells() {
    const [head, ...rows] = within(grid()).getAllByRole("row");
    const titles = within(head).getAllByRole("columnheader").map(wordsOf);
    return rows.flatMap((one) => {
      const [name, ...values] = [...one.children].map(wordsOf);
      return values.flatMap((value, index) => (value ? [[name, titles[index + 1], value].join(" | ")] : []));
    });
  }

  it("is one grid of gains and losses, and says where every one counts", async () => {
    answer = besideAPost;
    await openAt("/cities?view=neighbours");
    expect(cells()).toEqual([
      "Attic | Lamp Post or Reed Torch | +1 Dust",
      "Lamp Post | Lamp Post or Reed Torch | −2 Food",
      "Lamp Post | Bog | +1 Food each",
      "Reed TorchOnly Reed Folk | Pond or Deep Pond | +3 Food each",
    ]);
  });

  it("shows a loss in another colour than a gain", async () => {
    answer = besideAPost;
    await openAt("/cities?view=neighbours");
    const lineOf = (words: string) => within(grid()).getByText(words, { selector: "span, div" }).closest("div");
    expect(lineOf("−2 Food")).toHaveClass(neighbourStyles.loss);
    expect(lineOf("+1 Dust")).not.toHaveClass(neighbourStyles.loss);
  });

  it("names no neighbours that no faction has together, nor another of what an empire has once", async () => {
    onPhone();
    answer = { ...besideAPost, districts: [attic, { ...post, building: { ...post.building, limit: "onePerEmpire" } }, reedTorch] };
    const beside = { ...post.adjacency[1], beside: [{ name: "Lamp Post", districts: [torch, post.building.ref, attic.building.ref] }] };
    answer.districts[1].adjacency = [beside];
    await openAt(`/cities?view=neighbours&district=${post.building.ref.key}`);
    expect(cells()).toEqual(["Attic | It gets | −2 Food"]);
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
      expect(cells()).toEqual(["Attic | It gives | +1 Food each from level 2"]);
      await act(() => router.navigate(`/cities?view=neighbours&district=${torch.key}`));
      expect(screen.getByText(/gives nothing to it/)).toBeInTheDocument();
    });

    it("says it in the inspector too", async () => {
      await openAt("/cities?open=District_Post");
      expect(section("Gives to its neighbours")).toBe("Attic +1 Food · each Lamp Post from level 2");
    });
  });

  it("has only what the chosen faction can build, by its own names", async () => {
    answer = besideAPost;
    await openAt("/cities?view=neighbours");
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), reed.name));
    expect(cells()).toEqual(["Attic | Reed Torch | +1 Dust", "Reed Torch | Pond or Deep Pond | +3 Food each"]);
    expect(count()).toBe("2 of 3 Districts");
  });

  it("names the Districts that no neighbour changes", async () => {
    await openAt("/cities?view=neighbours");
    await click(button("How neighbours work"));
    expect(screen.getByText(/No neighbour gives anything to Attic\./)).toBeInTheDocument();
  });

  it("opens a District beside the grid", async () => {
    answer = besideAPost;
    const router = await openAt("/cities?view=neighbours");
    button("Lamp Post").focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(inspector().getByRole("heading", { name: "Lamp Post" })).toBeInTheDocument();
    expect(router.state.location.search).toBe(`?view=neighbours&open=${post.building.ref.key}`);
    expect(cells()).toHaveLength(4);
  });

  it("shows one District at a time on a phone: what it gets, and what it gives", async () => {
    answer = besideAPost;
    onPhone();
    const router = await openAt(`/cities?view=neighbours&faction=${lantern.key}`);
    expect(cells()).toEqual(["Lamp Post | It gets | +1 Dust"]);
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "What I build" }), "Lamp Post"));
    expect(cells()).toEqual([
      "Attic | It gives | +1 Dust",
      "Lamp Post | It gets | −2 Food",
      "Lamp Post | It gives | −2 Food",
      "Bog | It gets | +1 Food each",
    ]);
    expect(router.state.location.search).toBe(`?view=neighbours&faction=${lantern.key}&district=${post.building.ref.key}`);
  });

  it("shows the same District to somebody who gets the address", async () => {
    onPhone();
    await openAt(`/cities?view=neighbours&district=${attic.building.ref.key}`);
    expect(screen.getByRole("combobox", { name: "What I build" })).toHaveDisplayValue("Attic");
    expect(screen.getByText(/gets nothing from what stands beside it/)).toBeInTheDocument();
  });
});

describe("the inspector", () => {
  it("is closed until a name is pressed", async () => {
    answer = more(shrine);
    const router = await openAt("/cities");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Unlocked by" })).toBeInTheDocument();

    await click(button("Moth Shrine"));
    expect(router.state.location.search).toBe("?open=Improvement_Moth+Shrine");
    expect(inspector().getByText("Era 2 · one in each City")).toBeInTheDocument();
    expect(section("Unlocked by")).toBe("Technology: Ground Lens · Era 2");
    // The inspector says it now.
    expect(screen.queryByRole("columnheader", { name: "Unlocked by" })).not.toBeInTheDocument();

    await click(button("Close inspector"));
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Moth Shrine")).toHaveFocus();
  });

  it("leads from a building to the version of a faction, and back", async () => {
    await openAt("/cities?open=Improvement_Soup");
    expect(section("Unlocked by")).toContain("Technology: Rope · Era 1");
    await click(inspector().getByRole("button", { name: "Reed Folk" }));
    expect(inspector().getByText(/^Only Reed Folk/)).toBeInTheDocument();
    expect(section("Unlocked by")).toBe("Nothing: it is there from the start");
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByText("Era 1 · one in each City")).toBeInTheDocument();
  });

  it("shows what is known of a thing that no list has", async () => {
    others["/api/game/things/Resource_Ash/preview"] = {
      ref: { kind: "resource", key: "Resource_Ash", name: "Ash" },
      text: [{ text: "Nobody trades it." }],
      effects: [],
    };
    await openAt("/cities?open=Resource_Ash");
    expect(inspector().getByText("Nobody trades it.")).toBeInTheDocument();
  });

  it("opens the first level for a link to a higher one, and keeps the rest of the address", async () => {
    const soup = { kind: "improvement", key: "Improvement_Soup", name: "Soup Kitchen" };
    others["/api/game/things/Improvement_BigSoup/preview"] = { ref: soup, page: soup, effects: [] };
    const router = await openAt("/cities?faction=Faction_Reed&open=Improvement_BigSoup");
    expect(router.state.location.search).toBe("?faction=Faction_Reed&open=Improvement_Soup");
    expect(inspector().getByRole("heading", { level: 2, name: "Soup Kitchen" })).toBeInTheDocument();
  });

  it("offers a search where an old address leads to nothing", async () => {
    const router = await openAt("/cities?open=Improvement_Bakery");
    expect(inspector().getByText("This old address leads to nothing today. Search for the name.")).toBeInTheDocument();
    const box = inspector().getByRole("searchbox", { name: "Name" });
    expect(box).toHaveFocus();
    await act(() => userEvent.type(box, "soup{Enter}"));
    expect(router.state.location.search).toBe("?q=soup");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(button("Soup Kitchen")).toBeInTheDocument();
  });

  it("has the search ready in a panel that covers the page too", async () => {
    onPhone();
    // As a browser does: the first button gets the keyboard.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
      within(this).getByRole("button", { name: "Close inspector" }).focus();
    };
    const router = await openAt("/cities?open=Improvement_Bakery");
    await click(button("Close inspector"));
    // Now the panel comes with its answer in it.
    await act(() => router.navigate("/cities?open=Improvement_Bakery"));
    expect(screen.getByRole("searchbox", { name: "Name" })).toHaveFocus();
  });

  it("does not call a thing gone when its answer did not come", async () => {
    others["/api/game/things/Improvement_Bakery/preview"] = 503;
    await openAt("/cities?open=Improvement_Bakery");
    expect(inspector().getByRole("alert")).toHaveTextContent("The entry could not be loaded. Try again");
    delete others["/api/game/things/Improvement_Bakery/preview"];
    await click(inspector().getByRole("button", { name: "Try again" }));
    expect(inspector().getByText(/leads to nothing today/)).toBeInTheDocument();
  });
});

describe("how Approval works", () => {
  const takes = (words: string): EffectLine => ({ text: [{ text: words }], change: { how: "takes", of: ["approval"] } });
  const loss = (kind: Kind, name: string, words: string, key = name) => ({ by: { kind, key, name }, lines: [takes(words)] });
  const fromTrait = (key: string, name: string, trait: string, ...lines: string[]) => ({
    faction: { kind: "majorFaction" as const, key, name },
    trait: { kind: "trait" as const, key: trait, name: trait },
    lines: lines.map((text): EffectLine => ({ text: [{ text }] })),
  });
  const all: Approval = {
    ...approval,
    losses: [
      loss("improvement", "Moth Shrine", "-2 Approval on Bakers", shrine.ref.key),
      loss("population", "Moths", "-3 Approval on Poets"),
      loss("population", "Toads", "-3 Approval on Poets"),
      loss("status", "Locked Out", "-80 Approval"),
      { ...loss("status", "Rust", ""), lines: [] },
    ],
    fromEvents: [{ turns: 5, amounts: [-1, -4] }],
    fromFactions: [
      fromTrait("Faction_Lantern", "Lantern Guild", "Lamps", "+4 Approval on Lamps"),
      fromTrait("Faction_Owl", "Owl Court", "Lamps", "+4 Approval on Lamps"),
      fromTrait("Faction_Reed", "Reed Folk", "Reeds", "Adds to Reeds:", "+1 Approval"),
    ],
  };
  const reedCap = "For the Reed Folk it stays at 2.";
  const lanternCaps =
    "For the Lantern Guild it is 1 less, and each City can attach 1 Territory more." +
    "For the Lantern Guild Oil Level at 4 Jars ends the City Cap.";
  const fold = () => button("How Approval works");
  const part = (title: string) => wordsOf(screen.getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

  // The page loads it when it is opened. No test waits for that.
  beforeAll(() => import("./ApprovalParts"));

  beforeEach(() => {
    others["/api/game/approval"] = all;
    const [withPost, ...rest] = besideAPost.districts;
    const adjacency = withPost.adjacency.map((one) => ({ ...one, of: "approval" as const, amount: -6 }));
    answer = { ...more(shrine), districts: [{ ...withPost, adjacency }, ...rest] };
  });

  it.each(["/cities", "/cities?view=districts", "/cities?helps=dust"])("is closed at first at %s", async (address) => {
    await openAt(address);
    expect(fold()).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Every City starts with 35 Approval")).toBeInTheDocument();
  });

  it("is open for whoever asks what helps with Approval, by the address and by the button", async () => {
    await openAt("/cities?helps=approval");
    expect(fold()).toHaveAttribute("aria-expanded", "true");
    await click(button("Dust"));
    expect(fold()).toHaveAttribute("aria-expanded", "false");
    await click(button("Approval"));
    expect(fold()).toHaveAttribute("aria-expanded", "true");
  });

  it("says what each step gives, and what lowers it", async () => {
    await openAt("/cities?helps=approval");
    const steps = within(screen.getByRole("heading", { name: "What it gives" }).closest("section")!);
    expect(steps.getAllByRole("row").slice(1).map(wordsOf)).toEqual([
      "Grumpy 0 to below 20−10% Food and Industry−5% Dust",
      "Yawning 20 to below 70no changeno change",
      "Humming 70 to 90+25% Food and Industry+8% Dust and Influence",
    ]);
    expect(screen.getByText(/^In a City only/)).toHaveTextContent(
      "In a City only 20 and 70 matter: below 70 it loses the +25%. For the average of your empire every point counts.",
    );
    expect(part("What lowers it")).toBe(
      "Growth: −4 for each of your Bakers, −7 for each of your Sofa Guests. Poets cost nothing." +
        "For the Owl Court: −2 more for each Night Owls among your Bakers." +
        "For the Reed Folk a tile beside a River or Lake gives no Approval, nor any other yield." +
        "Attic beside Lamp Post: −6.Locked Out: −80 Approval.Some events: −1 or −4 for 5 turns." +
        "War Fatigue and a lack of Dust: how much they take is Not known." +
        "4 Bakers and nothing that raises Approval: 35 − 16 = 19, Grumpy.",
    );
    expect(part("Too many Cities")).toBe(
      "The first above your City Cap costs 12 in every City and Camp, each further one 25 more. Occupied Cities count too." +
        "The City Cap is 2, and 1 more with Era 2 and 3.The deed First Light of Tidefall 1 adds 1: Be the first to light 12 Beacons." +
        reedCap +
        lanternCaps,
    );
    expect(part("What to do, and what it costs")).toContain(
      "Move one of your Bakers to the Poets: +4 Approval and +3 Science, but −5 Food." +
        "Before other bonuses, and only while the Poets have a free slot." +
        "For the Owl Court: one of your Bakers to the Poets +4 Approval (+6 for each Night Owls) and +3 Science, but −2 Dust.",
    );
    expect(part("If it stays low")).toContain(
      "stays there for 6 turns at Normal speed, all Councilors lose their seats, all Decrees end, and every City has −30% Food and Science for 3 turns." +
        " After that +45 Approval for 8 turns.",
    );
  });

  it("says to whoever has chosen a faction only what is for it, and the rest behind one more step", async () => {
    await openAt("/cities?helps=approval&faction=Faction_Lantern");
    const cities = within(screen.getByRole("heading", { name: "Too many Cities" }).closest("section")!);
    expect(cities.getByText(/^For the Lantern Guild it is/)).toBeVisible();
    expect(cities.getByText(reedCap)).not.toBeVisible();
    await click(cities.getByText("Other factions"));
    expect(cities.getByText(reedCap)).toBeVisible();
    expect(part("What to do, and what it costs")).not.toContain("Owl Court");
  });

  it("counts for a faction with what its people give there", async () => {
    await openAt("/cities?helps=approval&faction=Faction_Owl");
    expect(part("What to do, and what it costs")).toContain(
      "Move one of your Bakers to the Poets: +4 Approval (+6 for each Night Owls) and +3 Science, but −2 Dust.",
    );
    // The example counts with people who cost less than their own.
    expect(part("What lowers it")).toContain("−2 more for each Night Owls among your Bakers.");
    expect(part("What lowers it")).not.toMatch(/nothing that raises Approval|Reed Folk/);
  });

  it("folds what costs Approval, with how many there are", async () => {
    await openAt("/cities?helps=approval");
    const title = screen.getByRole("heading", { name: "Peoples that cost Approval (2)" });
    expect(screen.getByRole("link", { name: "Toads" })).not.toBeVisible();
    await click(title);
    expect(screen.getByRole("link", { name: "Toads" })).toBeVisible();
    expect(part("Peoples that cost Approval (2)")).toBe("−3 Approval on Poets: Moths, Toads");
    expect(part("Statuses that cost Approval (2)")).toBe("−80 Approval: Locked OutNot one number: Rust");
  });

  it("puts what a faction has of its own above the list, and leads to it", async () => {
    const own = () => screen.queryByRole("list", { name: "From the traits of a faction" });
    await openAt("/cities?helps=approval");
    expect(own()).toHaveTextContent("Lantern GuildOwl Court+4 Approval on Lamps Reed FolkAdds to Reeds: +1 Approval");
    expect(within(own()!).getByRole("link", { name: "Reed Folk" })).toHaveAttribute("href", "/factions/Faction_Reed");
    await click(button("Dust"));
    expect(own()).not.toBeInTheDocument();
  });

  it("opens an improvement that takes some beside what it gives", async () => {
    await openAt("/cities?helps=approval");
    const title = "Improvements that cost Approval, and what they give (1)";
    await click(screen.getByRole("heading", { name: title }));
    expect(part(title)).toMatch(/^Moth Shrine \(Era 2\): ./);
    await click(within(screen.getByRole("heading", { name: title }).closest("section")!).getByRole("button"));
    expect(inspector().getByRole("heading", { level: 2, name: "Moth Shrine" })).toBeInTheDocument();
    expect(fold()).toHaveAttribute("aria-expanded", "true");
  });

  it("leads to the list of what raises it, which then stands right below", async () => {
    const router = await openAt("/cities?view=districts&helps=approval");
    await click(button(/^What raises Approval/));
    expect(router.state.location.search).toBe("?helps=approval");
    expect(fold()).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toHaveTextContent(count()!);
  });

  it("closes also what a reader has opened by hand, or the list would stand below the window", async () => {
    await openAt("/cities");
    await click(fold());
    await click(button(/^What raises Approval/));
    expect(fold()).toHaveAttribute("aria-expanded", "false");
    // And again, now that the address stays the same.
    await click(fold());
    await click(button(/^What raises Approval/));
    expect(fold()).toHaveAttribute("aria-expanded", "false");
  });

  it("leaves out what is not known, and never says a wrong number", async () => {
    const cityCap = { start: null, first: null, further: null, changes: [] };
    const nothing = { start: null, steps: [], vocations: [], cityCap, losses: [], fromEvents: [], overthrow: null, fromFactions: [], noneByWater: [] };
    others["/api/game/approval"] = nothing satisfies Approval;
    await openAt("/cities?helps=approval");
    expect(part("What lowers it")).toBe("Attic beside Lamp Post: −6.War Fatigue and a lack of Dust: how much they take is Not known.");
    expect(part("Too many Cities")).toBe("What they cost: Not known.");
    expect(screen.queryByText(/null|undefined|NaN|starts with/)).not.toBeInTheDocument();
  });

  it("is not there without an answer about it", async () => {
    others["/api/game/approval"] = 503;
    await openAt("/cities?helps=approval");
    expect(screen.queryByRole("button", { name: "How Approval works" })).not.toBeInTheDocument();
    expect(table()).toBeInTheDocument();
  });
});
