import { act, cleanup, render, screen, within, fireEvent, renderHook } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import { units } from "@/game/answers/units";
import type { BuildingRow, FactionAction, MajorFactionAnswer, TechnologyRow, UnitRow, UnitsCompared } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";
import { closeAllParts } from "./openParts";
import type { EffectLine, Ref, Source } from "@/game/types";
import type { Combat, Unit } from "@/game/unitTypes";

/** What the server says about one faction. */
const answers = vi.fn<(key: string) => Response | Promise<Response>>();
let reedFolk: MajorFactionAnswer;
/** The units with the numbers that stand on Units. */
let onUnits: Unit[];
/** What it says about all of them. */
const list = vi.fn<() => Response>();
/** The place a reader has scrolled to. */
let reached: string | undefined;

beforeEach(() => {
  closeAllParts();
  forgetAll();
  localStorage.clear();
  reached = undefined;
  // jsdom lays nothing out, so all headings would be in the same place.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const last = reached && document.getElementById(reached);
    const isPassed = last && (this === last || this.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { top: isPassed ? 0 : 500 } as DOMRect;
  });
  reedFolk = structuredClone(majorFaction);
  onUnits = [];
  list.mockReset().mockImplementation(() => Response.json(factions));
  answers.mockReset().mockImplementation((key) => Response.json({ ...reedFolk, ref: { ...reedFolk.ref, key } }));
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/info") return Response.json(info);
    if (path === "/units") return Response.json({ ...units, units: onUnits });
    return path === "/factions" ? list() : answers(path.replace("/factions/", ""));
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
  // The faction itself can come a moment after the list.
  await act(async () => undefined);
  return router;
}

/** Every window is narrow, and as small as a phone. */
const onPhone = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

const press = (target: Element) => act(async () => userEvent.click(target));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const page = () => within(screen.getByRole("main"));
const others = () => within(screen.getByRole("navigation", { name: "Factions" }));
const contents = () => within(screen.getByRole("navigation", { name: "On this page" }));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
/** What stands beside a name, on the whole page or in one part of it. */
const beside = (name: string, inside = page()) => wordsOf(inside.getByText(name, { selector: "dt, dt *" }).closest("div")?.querySelector("dd"));
/** The words of a part of the page with its heading. */
const part = (name: string) => wordsOf(page().getByRole("heading", { name: new RegExp(`^${name}( \\d+)?$`) }).closest("section, details"));
/** The rows of a table without its titles, each with what stands in its cells. */
const rowsOf = (table: string) =>
  within(page().getByRole("table", { name: table })).getAllByRole("row").slice(1).map((row) => [...row.children].map(wordsOf));
/** What stands in the lists of a part. */
const itemsOf = (name: string) =>
  within(page().getByRole("heading", { name: new RegExp(`^${name}( \\d+)?$`) }).closest("section, details")!)
    .getAllByRole("listitem")
    // What one of them does is a list, too.
    .filter((item) => !item.parentElement?.closest("li"))
    .map(wordsOf);
/** The factions in the list of all, in its order. */
const listed = () => rowsOf("Major factions").map(([name]) => name);

const ref = (kind: Ref["kind"], name: string): Ref => ({ kind, key: name, name });
const line = (...text: EffectLine["text"]): EffectLine => ({ text });
const industry = ref("term", "Sweat");
const technology = (name: string, era: number | undefined, more: Partial<TechnologyRow> = {}): TechnologyRow => ({
  ref: ref("technology", name),
  era,
  lowestPrice: era && era * 100,
  opens: [],
  opensToo: [],
  gives: [],
  effects: [],
  requires: [],
  excludes: [],
  sources: [],
  ...more,
});

const building = (name: string, more: Partial<BuildingRow> = {}): BuildingRow => ({
  ref: ref("improvement", name),
  costs: [{ purpose: "build", amount: 1500, currency: industry }],
  effects: [line({ text: "+2 Naps" }), line({ text: "+1 Yawn" })],
  givesUnits: [],
  sources: [],
  ...more,
});

describe("the list of all factions", () => {
  it("begins with those that are easy to play, says what each one does and has, and opens one with a press anywhere on its row", async () => {
    const router = await openAt("/factions?as=table");
    expect(rowsOf("Major factions")).toEqual([
      ["Lantern Guild", "Neighbours", "Mild", "Turns copper into light.", "Units Spark (2)Technologies Rope"],
      ["Owl CourtA version of the Reed Folk", "Judges", "Hard", "Watches.", "Technologies Rope"],
      ["Reed Folk", "Neighbours", "Hard", "Turns light off.", "Technologies Rope"],
    ]);

    await press(page().getByText("Turns light off."));
    expect(router.state.location.pathname).toBe("/factions/Faction_Reed");
    expect(await screen.findByRole("heading", { level: 1, name: "Reed Folk" })).toBeInTheDocument();
  });

  it("has the faction of My game first", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Reed", name: "Reed Folk" } }));
    await openAt("/factions?as=table");
    expect(listed()).toEqual(["Reed FolkYour faction", "Lantern Guild", "Owl CourtA version of the Reed Folk"]);
  });

  it("also stands at an address that no faction has", async () => {
    await openAt("/factions/Faction_Nobody");
    expect(screen.getByRole("alert")).toHaveTextContent("No faction has this address");
    expect(document.title).toBe("No such faction | Endless Legend 2");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(page().getByRole("link", { name: /^Reed Folk/ })).toBeInTheDocument();
    expect(answers).toHaveBeenCalledTimes(1);
  });

  it("shows the minor factions for the address of one that is not there", async () => {
    await openAt("/factions/Minor_Moth");
    expect(screen.getByRole("alert")).toHaveTextContent("No minor faction has this address. These are all of them:");
    expect(await page().findByRole("button", { name: "Marsh Choir" })).toBeInTheDocument();
    expect(page().getByRole("link", { name: "Minor" })).toHaveAttribute("aria-current", "page");
  });
});

describe("the first page of the site", () => {
  it("has one line for each faction, from the easiest to the hardest, and the table one press away", async () => {
    const router = await openAt("/");
    expect(router.state.location.pathname).toBe("/factions");
    expect(page().getAllByRole("listitem")).toHaveLength(3);
    expect(page().getByRole("link", { name: /^Lantern Guild/ })).toHaveAttribute("href", "/factions/Faction_Lantern");
    await press(button("Compare"));
    expect(router.state.location.search).toBe("?compare=choose");
    await act(() => router.navigate(-1));
    await press(page().getByRole("link", { name: "As a table" }));
    expect(page().getByRole("table", { name: "Major factions" })).toBeInTheDocument();
    await press(page().getByRole("link", { name: "Overview" }));
    expect(router.state.location.search).toBe("");
  });

  it("is the table for an older address with an order", async () => {
    await openAt("/factions?sort=name");
    expect(page().getByRole("table", { name: "Major factions" })).toBeInTheDocument();
  });
});

describe("the page of a faction", () => {
  it("shows what the list knows at once, and the rest when it comes", async () => {
    let answer = (_: Response) => {};
    answers.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await openAt("/factions/Faction_Reed");
    expect(page().getByText("Turns light off.")).toBeInTheDocument();
    expect(page().getByText("Loading Reed Folk")).toBeInTheDocument();
    expect(others().getByRole("link", { name: "Reed Folk" })).toHaveAttribute("aria-current", "page");

    await act(async () => answer(Response.json(reedFolk)));
    expect(page().queryByText("Loading Reed Folk")).not.toBeInTheDocument();
    expect(page().getByText("“Must you?”")).toBeInTheDocument();
  });

  it("keeps what is known when the rest could not be loaded, with the way to the others", async () => {
    answers.mockResolvedValueOnce(new Response(null, { status: 500 }));
    await openAt("/factions/Faction_Reed");
    expect(page().getByRole("alert")).toHaveTextContent("Everything else about the Reed Folk could not be loaded.");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
    expect(page().getByText("Turns light off.")).toBeInTheDocument();
    expect(page().getByRole("heading", { name: "Start" })).toBeInTheDocument();
    expect(page().getByRole("link", { name: "Rope" })).toBeInTheDocument();

    await press(others().getByRole("link", { name: "Owl Court" }));
    expect(page().queryByRole("alert")).not.toBeInTheDocument();
    expect(page().getByRole("heading", { name: "Playstyle" })).toBeInTheDocument();
    await press(others().getByRole("link", { name: "Reed Folk" }));
    await press(button("Try again"));
    expect(page().queryByRole("alert")).not.toBeInTheDocument();
    expect(page().getByRole("heading", { name: "Playstyle" })).toBeInTheDocument();
  });

  it("has the powers that a technology or a trait gives it, and those that it has from the start", async () => {
    const ref = (name: string): Ref => ({ kind: "factionAction", key: `Act_${name}`, name });
    const from: Ref = { kind: "technology", key: "Tech_Rope", name: "Rope" };
    const otherPowers = [
      { ref: ref("Hum"), text: [{ text: "Hums along." }], from: [] },
      { ref: ref("Knot"), text: [{ text: "Ties one." }], from: [from] },
    ];
    answers.mockImplementation(() => Response.json({ ...reedFolk, otherPowers }));
    await openAt("/factions/Faction_Reed");
    expect(part("Other faction powers")).toBe("Other faction powers 2Hum Hums along.Knot Ties one.From Rope");
    expect(page().getByRole("link", { name: "Knot" })).toHaveAttribute("href", "/codex?view=entry&entry=Act_Knot");

    cleanup();
    forgetAll();
    answers.mockImplementation(() => Response.json({ ...reedFolk, otherPowers, actions: [], gauges: [], stances: [] }));
    await openAt("/factions/Faction_Reed#actions");
    expect(part("Faction powers")).toBe("Faction powers 2Hum Hums along.Knot Ties one.From Rope");
  });

  it("comes back when the list of all factions could not be loaded at first", async () => {
    list.mockReturnValueOnce(new Response(null, { status: 500 }));
    await openAt("/factions/Faction_Reed");
    expect(page().getByRole("alert")).toHaveTextContent("The factions could not be loaded.");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Factions");
    await press(button("Try again"));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
    expect(page().getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("has its own title, description and address for the search engines, and each of them once", async () => {
    await openAt("/factions/Faction_Reed");
    const head = (selector: string) => [...document.querySelectorAll(selector)];
    expect(head("title").map((tag) => tag.textContent)).toEqual(["Reed Folk · Faction, playstyle and traits | Endless Legend 2"]);
    expect(head("meta[name='description']").map((tag) => tag.getAttribute("content"))).toEqual(["Turns light off."]);
    expect(head("link[rel='canonical']").map((tag) => tag.getAttribute("href"))).toEqual(["https://endlessworkshop.dev/factions/Faction_Reed"]);

    await press(others().getByRole("link", { name: "All major factions" }));
    expect(head("title").map((tag) => tag.textContent)).toEqual(["Factions, playstyle and difficulty | Endless Legend 2"]);
    expect(head("link[rel='canonical']").map((tag) => tag.getAttribute("href"))).toEqual(["https://endlessworkshop.dev/factions"]);
  });

  it("lists its parts, and goes to one with the keyboard", async () => {
    const router = await openAt("/factions/Faction_Reed?all=1");
    const places = contents().getAllByRole("link");
    // Whatever is in the list is on the page.
    for (const place of places) expect(document.querySelector(place.getAttribute("href")!.replace(/^.*#/, "#"))).toBeInTheDocument();
    expect(places.map(wordsOf)).toEqual(expect.arrayContaining(["Playstyle", "Start", "Not available 1", "Traits 5", "Story"]));

    contents().getByRole("link", { name: "Not available 1" }).focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(router.state.location.hash).toBe("#cannot-have");
    expect(screen.getByRole("heading", { name: /^Not available/ })).toHaveFocus();
  });

  it("goes from faction to faction, and stays at the part a reader has reached", async () => {
    const router = await openAt("/factions/Faction_Reed?all=1");
    await press(others().getByRole("link", { name: "Owl Court" }));
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Owl");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Owl Court");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(contents().getByRole("link", { name: "Playstyle" })).toHaveAttribute("aria-current", "location");

    reached = "traits";
    await act(async () => window.dispatchEvent(new Event("scroll")));
    expect(contents().getByRole("link", { name: "Traits 5" })).toHaveAttribute("aria-current", "location");
    await press(others().getByRole("link", { name: "Lantern Guild" }));
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Lantern#traits");
    expect(await screen.findByRole("heading", { name: "Traits 5" })).toHaveFocus();
  });

  describe("with parts that open", () => {
    const fold = (id: string) => document.getElementById(id)!.closest("details");
    const open = (id: string) =>
      act(async () => {
        fold(id)!.open = true;
        fireEvent(fold(id)!, new Event("toggle"));
      });
    const scrollTo = (id: string) =>
      act(async () => {
        reached = id;
        window.dispatchEvent(new Event("scroll"));
      });

    it("says in one line what is in each of them, and leaves it open for the next faction", async () => {
      await openAt("/factions/Faction_Reed");
      expect(fold("story")).not.toHaveAttribute("open");
      expect(wordsOf(fold("story")!.querySelector("summary"))).toBe("Story 3 chapters, 1 side quest, lore");
      await open("story");
      await press(others().getByRole("link", { name: "Owl Court" }));
      expect(fold("story")).toHaveAttribute("open");
      expect(fold("systems")).not.toHaveAttribute("open");
    });

    it("opens none for the next faction that nobody has opened", async () => {
      const router = await openAt("/factions/Faction_Reed");
      // At the end of the page, where the lines of all of them are in view.
      vi.stubGlobal("scrollY", 500);
      await scrollTo("systems");
      expect(contents().getByRole("link", { name: "Unique" })).toHaveAttribute("aria-current", "location");
      await press(others().getByRole("link", { name: "Owl Court" }));
      expect(router.state.location.hash).toBe("");
      for (const id of ["systems", "story"]) expect(fold(id)).not.toHaveAttribute("open");
    });

    it("stays at the place in an open one that a reader has reached", async () => {
      const router = await openAt("/factions/Faction_Reed");
      expect(contents().queryByRole("link", { name: "Not available 1" })).not.toBeInTheDocument();
      await open("systems");
      await scrollTo("cannot-have");
      expect(contents().getByRole("link", { name: "Not available 1" })).toHaveAttribute("aria-current", "location");
      await press(others().getByRole("link", { name: "Lantern Guild" }));
      expect(router.state.location.hash).toBe("#cannot-have");
    });

    it("opens all of them at once, on a phone too, and closes also those that were opened one by one", async () => {
      onPhone();
      Object.assign(reedFolk, { technologies: [technology("Rope", 1)], buildings: [building("Loft", { era: 1 })] });
      const router = await openAt("/factions/Faction_Reed");
      await open("story");
      await press(page().getByRole("link", { name: "Open all parts" }));
      for (const id of ["systems", "words", "research", "buildings", "story"]) expect(fold(id)).toBeNull();
      expect(router.state.location.search).toBe("?all=1");
      await press(page().getByRole("link", { name: "Close the parts" }));
      expect(router.state.location.search).toBe("");
      expect(fold("story")).not.toHaveAttribute("open");
    });

    it("has those open again when the window is loaded again", async () => {
      await openAt("/factions/Faction_Reed");
      await open("story");
      window.dispatchEvent(new Event("pagehide"));
      expect(sessionStorage.getItem("left-faction parts")).toBe('["story"]');
      vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "reload" }] as unknown as PerformanceEntryList);
      vi.resetModules();
      const { useOpenParts } = await import("./openParts");
      expect(renderHook(() => useOpenParts()).result.current).toEqual(["story"]);
    });
  });

  it("begins at the top, and leaves the place to the browser when a reader goes back", async () => {
    const router = await openAt("/factions/Faction_Reed");
    const read = document.documentElement;
    read.scrollTop = 700;
    await press(others().getByRole("link", { name: "Owl Court" }));
    expect(read.scrollTop).toBe(0);

    // The browser scrolls to where the reader has been.
    await act(async () => {
      await router.navigate(-1);
      read.scrollTop = 700;
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveFocus();
    expect(read.scrollTop).toBe(700);
  });

  it("has the two lists as buttons on a phone, and closes them again", async () => {
    onPhone();
    await openAt("/factions/Faction_Reed?all=1");
    expect(screen.queryByRole("navigation", { name: "Factions" })).not.toBeInTheDocument();
    await press(button(/^Reed Folk/));
    expect(others().getByRole("link", { name: "All major factions" })).toBeInTheDocument();
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("navigation", { name: "Factions" })).not.toBeInTheDocument();
    expect(button(/^Reed Folk/)).toHaveFocus();

    await press(button(/^Playstyle/));
    await press(contents().getByRole("link", { name: /^Traits/ }));
    expect(screen.queryByRole("navigation", { name: "On this page" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Traits/ })).toHaveFocus();
  });

  it("becomes the faction of My game with one press, and a second one changes nothing", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Owl", name: "Owl Court" }, era: 3 }));
    await openAt("/factions/Faction_Reed");
    const kept = () => JSON.parse(localStorage.getItem("myGame") ?? "null");
    await press(button("I play the Reed Folk"));
    expect(kept()).toEqual({ faction: { key: "Faction_Reed", name: "Reed Folk" }, era: 3 });

    await press(button("Your faction"));
    expect(kept().faction.key).toBe("Faction_Reed");
    // It opens the place where the faction can be changed.
    const panel = within(screen.getByRole("region", { name: "My faction" }));
    expect(await panel.findByRole("button", { name: "Reed Folk" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("what a faction is", () => {
  it("starts with a hero, an army and technologies", async () => {
    const moth = { ref: ref("unit", "Moth"), unitClass: ref("unitClass", "Flying"), tier: 0, health: 30, fromTheStart: true };
    reedFolk.startsWith = [ref("hero", "Old Gran"), ref("unit", "Moth"), ref("unit", "Moth"), ref("unit", "Newt")];
    reedFolk.heroes = [{ ref: ref("hero", "Old Gran"), heroClass: "Singer", unitClass: ref("unitClass", "Ranged"), health: 9, traits: [], sources: [] }];
    reedFolk.units = [moth, { ...moth, ref: ref("unit", "Newt"), health: null }];
    await openAt("/factions/Faction_Reed");
    expect(beside("Hero")).toBe("Old Gran (Singer, Ranged)");
    expect(beside("Units")).toBe("2 Moth (Flying, 30 Health) and Newt (Flying, Health not known)");
    // The trait gives it, so it does not stand among the traits as well.
    expect(beside("Rope")).toContain("Knows how to tie a knot");
    expect(page().queryByText("Born with Rope")).not.toBeInTheDocument();
  });

  it("says what a technology of its own opens where the trait has no words", async () => {
    const rope = reedFolk.traits.find(({ gives }) => gives.length > 0)!;
    rope.effects = [];
    reedFolk.technologies = [{ ref: rope.gives[0], era: 1, opens: [ref("improvement", "Hammock")], opensToo: ["Swing"], gives: [], effects: [], requires: [], excludes: [], sources: [] }];
    await openAt("/factions/Faction_Reed");
    expect(beside("Rope")).toBe("Unlocks Hammock, Swing");
  });

  it("has traits, with what the game hides, gets wrong or does not explain", async () => {
    reedFolk.traits.push({ ref: { kind: "trait", key: "Trait_Odd", name: "Odd Smell" }, effects: [], gives: [], statuses: [] });
    await openAt("/factions/Faction_Reed");
    expect(beside("Whispers")).toBe("They hear everything.+2 EarsAdds an effect to Reed Torch:+1 Whisper per MothAlso, though the game does not tell you:+3 Moss on Beds");
    expect(beside("Moss Beds")).toBe("The game does not tell you:+3 Moss on Beds");
    expect(beside("Cold Feet")).toContain("+10 Moss per Boot on Beds, +5 Damp per Boot on Beds");
    // This tooltip has no amount, so nothing is wrong in it.
    expect(beside("Late Supper")).toBe(
      "After a late Supper: +4 Say per Course",
    );
    expect(beside("Cold Feet")).toContain("Sulking−1 Songs");
    expect(beside("Odd Smell")).toBe("Not known");
  });

  it("cannot have some things, and says so when it can have everything", async () => {
    await openAt("/factions/Faction_Reed?all=1");
    expect(part("Not available")).toBe("Not available 1Buildings Lamp Post1 unlocked by other Populations Long Perch");

    reedFolk.cannotHave = { count: 0, technologies: [], buildings: [], openedByPeoples: [] };
    await press(others().getByRole("link", { name: "Lantern Guild" }));
    expect(part("Not available")).toBe("Not available –");
    expect(contents().getByRole("link", { name: "Not available" })).toBeInTheDocument();
  });

  it("has a story, a way to be played by the computer, and lore", async () => {
    await openAt("/factions/Faction_Reed?all=1");
    expect(part("Story")).toBe(
      "Story The first choice comes on turn 5 at Night speed. Where a chapter names two quests, your choices decide which one comes. " +
        "All steps, choices and rewardsChapter 1 Lights OutChapter 2 Bang the Drum or Hush Now" +
        "Chapter 3 Three Knocks, then Somebody Is There or Nobody Is ThereSide quests A Lost Slipper" +
        "“Must you?”Folk with big ears.It began with a lamp.Leader: Old Rushes",
    );
    expect(page().getAllByRole("link", { name: "Lights Out" }).at(-1)).toHaveAttribute("href", expect.stringMatching(/^\/quests\//));
    expect(beside("Moody")).toBe("Never says why.");
  });

  it("does not say the same twice in its lore", async () => {
    reedFolk.lore = reedFolk.introduction;
    await openAt("/factions/Faction_Reed");
    expect(part("Story")).toMatch(/A Lost Slipper“Must you\?”Folk with big ears\.Leader: Old Rushes$/);
  });

  it.each([
    ["affinity", /^Quiet Side Affinity$/],
    ["lore", /^“Must you\?”/],
  ])("still has the place that an older link leads to: %s", async (place, words) => {
    await openAt(`/factions/Faction_Reed#${place}`);
    expect(wordsOf(document.activeElement!)).toMatch(words);
  });
});

describe("a version of another faction", () => {
  const labour: Ref = { kind: "term", key: "GameIndustry", name: "Labour" };
  const compared: UnitsCompared = {
    different: [
      {
        unit: { kind: "unit", key: "Owl_Heron", name: "Heron" },
        health: { here: 40, there: 44 },
        comes: { here: { fromTheStart: false, era: 2 }, there: { fromTheStart: false, era: 3 } },
        costs: {
          here: [{ purpose: "recruit", amount: 90, currency: labour, fromEra: 3 }],
          there: [{ purpose: "recruit", amount: 150, currency: labour, fromEra: 3 }],
        },
      },
    ],
    onlyHere: [{ kind: "unit", key: "Owl_Judge", name: "Judge" }],
    onlyThere: [],
  };
  /** What the server says about the Owl Court, a version of the Reed Folk. */
  const owlCourt = (): MajorFactionAnswer => {
    const { versions, traits, actions, units } = reedFolk;
    const [{ onlyHere, onlyThere }] = versions;
    const stare = { ref: onlyThere[0], effects: [{ text: [{ text: "+1 Stare" }] }], gives: [], statuses: [] };
    return {
      ...reedFolk,
      ref: { kind: "majorFaction", key: "Faction_Owl", name: "Owl Court" },
      versions: [{ faction: reedFolk.ref, isTheOriginal: true, onlyHere: onlyThere, onlyThere: onlyHere, units: compared }],
      traits: [...traits.filter(({ ref }) => !onlyHere.some(({ key }) => key === ref.key)), stare],
      actions: actions.slice(0, 1).map((action) => ({ ...action, ref: { ...action.ref, key: "Owl_Hush" } })),
      gauges: [{ name: "Silence", unit: "Nights", steps: [2, 1000].map((at, number) => ({ number, at: `${at}`, exceptions: [], opens: [], effects: [] })) }],
      cannotHave: { count: 0, technologies: [], buildings: [], openedByPeoples: [] },
      startsWith: [{ kind: "unit", key: units[0].ref.key, name: "Heron" }],
      units: units.map((unit) => ({ ...unit, era: 2 })),
    };
  };
  const rowOf = (name: string) => [...page().getByRole("rowheader", { name }).closest("tr")!.querySelectorAll("td")].map(wordsOf);

  it("stands beside the original in place of its traits", async () => {
    answers.mockImplementation((key) => Response.json(key === "Faction_Owl" ? owlCourt() : reedFolk));
    await openAt("/factions/Faction_Owl#traits");
    expect(document.activeElement).toHaveTextContent("Differences from the Reed Folk");
    expect(contents().getByRole("link", { name: "Differences from the Reed Folk" })).toBeInTheDocument();
    expect(rowOf("Powers")).toEqual(["Silence at 2 and 1,000 Nights", "–"]);
    const [only, original] = rowOf("Unique traits");
    expect(only).toBe("Stare +1 Stare");
    expect(original).toMatch(/^Dark Nights .*Whispers They hear everything.*Cold Feet .*Late Supper /);
    expect(rowOf("Shared traits")[0]).toMatch(/^Born with Rope technology known from turn 1Moss Beds /);
    expect(rowOf("Unique faction powers")).toEqual(["–", "Wave"]);
    expect(page().getByRole("link", { name: "Wave" })).toHaveAttribute("href", "/factions/Faction_Reed#actions");
    expect(rowOf("Not available")).toEqual(["–", "Lamp PostBuildings unlocked by other Populations: 1"]);

    await press(page().getByText("1 of 1 units differ"));
    expect(page().getByText("1 of 1 units differ").closest("summary")).toHaveTextContent(
      "1 of 1 units differ: 1 has less Health, 1 comes earlier, also another price (1). Only the Owl Court have the Judge.",
    );
    // In the words of the list of its units.
    expect(rowOf("Heron")).toEqual([
      "40 HealthEra 2, and one at the start90 Labour in Era 3",
      "44 HealthEra 3150 Labour in Era 3",
    ]);
    expect(page().queryByText(/nothing in common/)).toBeNull();
  });

  it("says where the people, technologies and buildings are when none of them is shared", async () => {
    const own = (one: { ref: Ref }) => ({ ...one, ref: { ...one.ref, name: `Owl ${one.ref.name}` } });
    const [people, technology, building] = [factions.minor[0].populations[0], majorFaction.technologies[0], majorFaction.buildings[0]];
    Object.assign(reedFolk, { populations: [people], technologies: [technology], buildings: [building], sharedBuildings: [] });
    const owls = { ...owlCourt(), populations: [own(people)], technologies: [own(technology)], buildings: [own(building)] };
    answers.mockImplementation((key) => Response.json(key === "Faction_Owl" ? owls : reedFolk));
    await openAt("/factions/Faction_Owl");
    const words = page().getByText(/nothing in common/);
    expect(words).toHaveTextContent("Population, Research and Buildings have nothing in common.");
    expect(within(words).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/factions/Faction_Owl#population", "/factions/Faction_Owl#research", "/factions/Faction_Owl#buildings",
    ]);
  });

  it("has its traits when the original cannot be loaded", async () => {
    answers.mockImplementation((key) => (key === "Faction_Owl" ? Response.json(owlCourt()) : new Response("", { status: 500 })));
    await openAt("/factions/Faction_Owl");
    expect(screen.getByRole("alert")).toHaveTextContent("The Reed Folk could not be loaded, so only the traits of the Owl Court stand here.");
    expect(beside("Stare")).toBe("+1 Stare");

    answers.mockImplementation((key) => Response.json(key === "Faction_Owl" ? owlCourt() : reedFolk));
    await press(button("Try again"));
    expect(rowOf("Unique faction powers")).toEqual(["–", "Wave"]);
  });

  it("is named on the page of the original", async () => {
    const router = await openAt("/factions/Faction_Reed");
    expect(part("Traits")).toContain("There is a version of this faction, the Owl Court: all differences");
    await press(page().getByRole("link", { name: "all differences" }));
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Owl#traits");
  });
});

describe("what only one faction has", () => {
  const quest = (name: string, more: Partial<Source> = {}): Source => ({ way: "quest", from: ref("quest", name), sometimes: false, onlyFor: [], ...more });
  it("says what each of its people brings, and what enough of them bring", async () => {
    reedFolk.actions = [{ ref: ref("factionAction", "Hum"), text: [], costs: [], numbers: [] }];
    reedFolk.sharedBuildings = [building("Choir Loft")];
    reedFolk.populations = [
      {
        ref: ref("population", "Reeds"),
        eats: { amount: 4, of: ref("term", "Soup") },
        effects: [line({ text: "+1 Song on Singers" }), line({ text: "+2 Soup from " }, { text: "a Hum", link: ref("factionAction", "Hum") })],
        work: ["Singers"],
        collection: [
          { number: 1, at: "3", exceptions: [], opens: [ref("improvement", "Choir Loft")], effects: [] },
          { number: 2, at: "1000", exceptions: [], opens: [], effects: [line({ text: "+9 Naps on Dancers" })] },
        ],
        madeBy: [ref("factionAction", "Hum"), ref("district", "Reed Bed")],
      },
      { ref: ref("population", "Mist"), explainedBy: { ...reedFolk.traits[0].ref }, eats: null, effects: [], work: [], collection: [], madeBy: [] },
    ];
    reedFolk.traits[0].text = [{ text: "Comes and goes." }];
    await openAt("/factions/Faction_Reed");
    // Only what each one brings hangs on its work.
    expect(part("Population")).toContain("The numbers count your whole empire. A bonus you have reached stays, even if you fall below the number later. “on Singers”: only while it works as one.");
    expect(part("Reeds")).toBe(
      "Reeds" +
        "Per Population +1 Song on Singers+2 Soup from a HumEats 4 Soup each turn" +
        "With 3 Unlocks Choir Loft" +
        "With 1,000 +9 Naps on Dancers" +
        "Produced by Hum, Reed Bed",
    );
    for (const name of ["Hum", "a Hum"]) {
      expect(page().getByRole("link", { name })).toHaveAttribute("href", "/factions/Faction_Reed#actions");
    }
    expect(page().getByRole("link", { name: "Reed Bed" })).toHaveAttribute("href", "/cities?open=Reed%20Bed");
    expect(part("Mist")).toBe("MistPer Population Comes and goes.Food upkeep: Not known");
    expect(contents().getByRole("link", { name: "Population 2" })).toBeInTheDocument();
  });

  it("has units, each with what it can become, and from when on", async () => {
    const unit = (name: string, more: Partial<UnitRow>, unitClass = "Swarm"): UnitRow => ({
      ref: ref("unit", name),
      unitClass: ref("unitClass", unitClass),
      tier: 0,
      health: 90,
      fromTheStart: false,
      ...more,
    });
    reedFolk.units = [
      unit("Heron", { era: 2 }),
      unit("Crane", {}),
      unit("Old Crane", { evolvesFrom: ref("unit", "Crane") }),
      unit("Newt", { fromTheStart: true }),
      unit("Eft", { era: 3, evolvesFrom: ref("unit", "Newt") }),
      unit("Great Eft", { health: null, evolvesFrom: ref("unit", "Eft") }, "Giant"),
      unit("Frog", { era: 1, evolvesFrom: ref("unit", "Newt") }),
    ];
    reedFolk.startsWith = [ref("unit", "Newt"), ref("unit", "Heron")];
    const step = (opens: Ref[]) => ({ number: 1, at: "1200", exceptions: [], opens, effects: [] });
    reedFolk.gauges = [
      { name: "Quiet", unit: "Pillows", steps: [step([])] },
      { name: "Murmur", unit: "Words", steps: [step([ref("unit", "Great Eft")]), { ...step([ref("unit", "Crane")]), at: "5" }, { ...step([ref("unit", "Old Crane")]), at: "9" }] },
    ];
    const fights = (name: string, combat: Combat | null): Unit => ({ ...units.units[0], ref: ref("unit", name), combat });
    onUnits = [
      fights("Newt", { health: 90, damageMin: 7, damageMax: 9, defense: 0, criticalChance: 0, movement: 3 }),
      fights("Heron", null),
    ];
    await openAt("/factions/Faction_Reed");
    expect(rowsOf("Units")).toEqual([
      ["NewtSwarm", "90", "7–9", "0", "3", "from the start", "Frog, 90 Health, Era 1Eft, 90 Health, Era 3Great Eft, Giant, Health not known, Murmur, 1,200 Words"],
      ["HeronSwarm", "90", "Not known", "Not known", "Not known", "Era 2, and one at the start", ""],
      // Nothing is known of it on Units. The gauge is named once in the row.
      ["CraneSwarm", "90", "", "", "", "Murmur, 5 Words", "Old Crane, 90 Health, 9 Words"],
    ]);
    // The place of the second gauge, and not of the first.
    expect(page().getByRole("link", { name: "Murmur, 1,200 Words" })).toHaveAttribute("href", "/factions/Faction_Reed#gauge-2");
    expect(page().getByRole("link", { name: /^All numbers, abilities and prices/ })).toHaveAttribute("href", "/units?faction=Faction_Reed");
  });

  it("has heroes with their class, and says how one of another faction comes", async () => {
    const hero = { heroClass: "Singer", unitClass: ref("unitClass", "Ranged"), health: 9, traits: [], sources: [quest("The Well")] };
    reedFolk.heroes = [
      { ...hero, ref: ref("hero", "Old Gran"), faction: reedFolk.ref },
      { ...hero, ref: ref("hero", "Young Eel"), faction: ref("minorFaction", "Marsh Choir") },
    ];
    await openAt("/factions/Faction_Reed");
    expect(part("Heroes")).toContain("Heroes 2");
    expect(rowsOf("Heroes")).toEqual([
      ["Old Gran", "Singer", "Ranged", "9", "Quest The Well"],
      ["Young EelA Hero of the Marsh Choir", "Singer", "Ranged", "9", "Quest The Well"],
    ]);
    expect(page().getAllByRole("link", { name: "The Well" })[0]).toHaveAttribute("href", "/quests/The%20Well");
    expect(page().getByRole("link", { name: /^Council seats/ })).toHaveAttribute("href", "/heroes?faction=Faction_Reed");
  });

  it("says what a technology shuts out, and that a quest gives only one of several", async () => {
    const answered = (answer: string) => ({ sources: [quest("The Fork", { answer })] });
    const opens = [ref("improvement", "Mill")];
    reedFolk.technologies = [
      technology("Left", undefined, { ...answered("Go left"), opens }),
      technology("Right", undefined, { ...answered("Go right"), opens }),
      technology("Map", undefined, { sources: [quest("The Shop", { answer: "Pay" })], opens }),
      technology("Paddle", 2, { excludes: [ref("technology", "Sail")], opens }),
    ];
    await openAt("/factions/Faction_Reed");
    expect(itemsOf("Research")).toEqual([
      "Paddle Era 2Exclusive with SailUnlocks Mill",
      "LeftQuest The Fork, if you choose Go left: only one of the twoUnlocks Mill",
      "RightQuest The Fork, if you choose Go right: only one of the twoUnlocks Mill",
      "MapQuest The Shop, if you choose PayUnlocks Mill",
    ]);
  });

  it("leads to the Codex for an action that something opens, but not for one that only a sentence names", async () => {
    const action = (name: string) => ({ text: name, link: ref("action", name) });
    reedFolk.technologies = [technology("Talks", 1, { opens: [ref("action", "Bargain")], effects: [line({ text: "Unlocks " }, action("Insist"))] })];
    await openAt("/factions/Faction_Reed");
    expect(page().getByRole("link", { name: "Bargain" })).toHaveAttribute("href", "/codex?view=entry&entry=Bargain");
    expect(page().getByText("Insist")).toBeInTheDocument();
    expect(page().queryByRole("link", { name: "Insist" })).not.toBeInTheDocument();
  });

  it("has technologies by Era, with what they open and do, and what others know by the same name", async () => {
    reedFolk.technologies = [
      technology("Echo", undefined, { sources: [quest("The Well"), quest("The Well"), quest("The Cave", { answer: "Shout", opens: "research" })] }),
      technology("Weaving", 2, { opens: [ref("unit", "Heron"), ref("improvement", "Loom")], opensToo: ["Weave for hire"], effects: [line({ text: "+3 Slippers" })] }),
      technology("Dyeing", 2, { gives: [{ dust: "40" }], forOthers: { factions: 2, era: 1, same: true } }),
      technology("Rope", 1, { effects: [line({ text: "+1 Knot" })], forOthers: { factions: 1, same: false } }),
    ];
    await openAt("/factions/Faction_Reed");
    expect(itemsOf("Research")).toEqual([
      "Rope Era 1One other faction: own version+1 Knot",
      "Weaving Era 2Unlocks Heron, Loom, Weave for hire+3 Slippers",
      "Dyeing Era 2Other factions: the same, Era 1Gives 40 Dust",
      "EchoQuest The Well, Quest The Cave, if you choose Shout, then it can be researchedNot known",
    ]);
    // Everything else about them stands there, already for this faction.
    expect(page().getByRole("link", { name: /^Prices and requirements/ })).toHaveAttribute("href", "/tech?faction=Faction_Reed&own=1");
  });

  it("has its own buildings by Era, says how those without one come, and names what others have too", async () => {
    const [trait] = reedFolk.traits;
    const opens = [ref("improvement", "Choir Loft")];
    reedFolk.technologies = [
      technology("Ladder", 4, { opens: [ref("improvement", "Loft")] }),
      technology("Old Song", undefined, { opens: [ref("improvement", "Bell")] }),
    ];
    reedFolk.populations = [{ ref: ref("population", "Reeds"), eats: null, effects: [], work: [], collection: [{ number: 1, at: "3", exceptions: [], opens, effects: [] }], madeBy: [] }];
    reedFolk.buildings = [
      building("Choir Loft"),
      // Its technology comes from a quest, whatever Era the building itself is of.
      building("Bell", { era: 5 }),
      building("Pier", { sources: [{ way: "trait", from: trait.ref, sometimes: false, onlyFor: [] }] }),
      building("Loft", { era: 4, forOthers: { factions: 2, era: 1, same: false } }),
      building("Raft", { era: 2, effects: [] }),
      building("Reed Hut"),
    ];
    reedFolk.sharedBuildings = [building("Mill", { era: 1 }), building("Well")];
    await openAt("/factions/Faction_Reed");
    const does = "+2 Naps+1 Yawn";
    expect(itemsOf("Buildings")).toEqual([
      "Raft Era 2Not known",
      `Loft Era 4Other factions: own version, Era 1${does}`,
      `Choir LoftWith 3 Reeds${does}`,
      `BellWith Old Song${does}`,
      `PierTrait ${trait.ref.name}${does}`,
      `Reed HutFrom the start${does}`,
    ]);
    expect(part("Buildings")).toContain("Shared with othersMill, Well");
    expect(page().getAllByRole("link", { name: trait.ref.name })[0]).toHaveAttribute("href", "/factions/Faction_Reed#traits");
    expect(page().getByRole("link", { name: /^Prices and all other/ })).toHaveAttribute("href", "/cities?faction=Faction_Reed");
  });

  it("folds its technologies on a phone, and opens them for who goes there", async () => {
    onPhone();
    await openAt("/factions/Faction_Reed");
    const folded = page().getByRole("heading", { name: /^Research/ }).closest("details");
    expect(folded).not.toHaveAttribute("open");
    await press(button(/^Playstyle/));
    await press(contents().getByRole("link", { name: /^Research/ }));
    expect(folded).toHaveAttribute("open");
  });

  it("leaves out what it does not have", async () => {
    Object.assign(reedFolk, { populations: [], units: [], heroes: [], technologies: [], buildings: [] });
    await openAt("/factions/Faction_Reed");
    for (const name of [/^Population/, /^Units/, /^Heroes/, /^Research/]) {
      expect(contents().queryByRole("link", { name })).not.toBeInTheDocument();
      expect(page().queryByRole("heading", { name })).not.toBeInTheDocument();
    }
  });
});

describe("the systems of a faction", () => {
  /** The cells of a row, after its name. */
  const cells = (name: string) =>
    within(page().getAllByRole("rowheader").find((head) => head.textContent?.startsWith(name))!.closest("tr")!)
      .getAllByRole("cell")
      .map(wordsOf);
  const influence = { kind: "resource", key: "Influence", name: "Influence" } as const;
  const action = (name: string, costs: FactionAction["costs"], cooldown?: string): FactionAction => ({
    ref: { kind: "factionAction", key: name, name },
    text: [{ text: `Does the ${name}.` }],
    costs,
    cooldown,
    numbers: [],
  });

  it("shows at each step of a gauge what it opens, an action with all that it does and costs", async () => {
    const bow = action("Bow", [{ amount: "0", currency: influence }], "3");
    const chant = action("Chant", [
      { amount: "5 + 1000 × Choirs", currency: influence, rises: { base: 1005, by: [{ amount: 1000, per: "Choir", perEra: false }], most: 9000 } },
    ]);
    chant.numbers = [
      { unit: "damage", amount: { base: 150, by: [] } },
      { unit: "range", amount: { base: 1, by: [{ amount: 1, per: "Voice", perEra: false }] } },
    ];
    reedFolk.stances = [];
    reedFolk.actions = [chant, bow];
    reedFolk.gauges = [
      {
        name: "Quiet",
        unit: "Pillows",
        lost: [{ text: "Somebody laughed." }],
        steps: [
          { number: 1, at: "2", exceptions: [], opens: [bow.ref], effects: [{ text: [{ text: "+1 Yawn" }] }] },
          { number: 2, at: "1000", exceptions: [], opens: [chant.ref, { kind: "unit", key: "Owl", name: "Owl" }], effects: [] },
        ],
      },
    ];
    await openAt("/factions/Faction_Reed");
    expect(part("Quiet")).toContain("2 Pillows BowDoes the Bow.Each time free, again after 3 turns+1 Yawn");
    expect(part("Quiet")).toContain(
      "1,000 Pillows ChantDoes the Chant.150 Damage, Range 1, +1 for each VoiceEach time 1,005 Influence, +1,000 for each Choir, at most 9,000Unlocks Owl",
    );
    expect(part("Quiet")).toContain("Steps can be lost: Somebody laughed.");
    // Links to its actions lead there.
    expect(document.getElementById("actions")).toHaveTextContent(/^2 Pillows/);
  });

  it("says what a gauge counts in the words of the glossary where its numbers have no unit", async () => {
    const steps = [{ number: 1, at: "2", exceptions: [], opens: [], effects: [] }];
    reedFolk.gauges = [{ name: "Murmur", unit: null, steps }];
    await openAt("/factions/Faction_Reed");
    expect(wordsOf(document.getElementById("gauge")?.closest("section, details"))).toBe("Murmur 1The Reed Folk talk like this near a wick.2");
  });

  it("says of a gauge only what neither the playstyle nor its actions have said", async () => {
    const gauge = () => wordsOf(document.getElementById("gauge")!.closest("section"));
    const names = (name: string) => ({ text: name, link: { kind: "term", key: name, name } as const });
    const bow = { ...action("Bow", []), text: [{ text: "Only near a " }, names("Lamp")] };
    const text = [
      { text: "The Quiet is what it is.\nIt grows with every " },
      names("Pillow"),
      { text: ".\nTo have more of them, build a " },
      names("Loom"),
      { text: ".\nAll of it only near a " },
      names("Lamp"),
    ];
    reedFolk.actions = [bow];
    reedFolk.gauges = [{ name: "Quiet", unit: "Pillows", text, steps: [{ number: 1, at: "2", exceptions: [], opens: [], effects: [] }] }];
    await openAt("/factions/Faction_Reed");
    expect(gauge()).toBe(`Quiet 1${wordsOf({ textContent: text.map(({ text }) => text).join("") } as Element)}2 Pillows`);

    cleanup();
    forgetAll();
    reedFolk.howItPlays = [{ title: "Quiet", text: [{ text: "More for every " }, names("Pillow")] }];
    await openAt("/factions/Faction_Reed");
    expect(gauge()).toBe("Quiet 1To have more of them, build a Loom.2 Pillows");

    // One action that does not say it: then it is not said of all.
    cleanup();
    forgetAll();
    reedFolk.actions = [bow, action("Hum", [])];
    await openAt("/factions/Faction_Reed");
    expect(gauge()).toBe("Quiet 1To have more of them, build a Loom. All of it only near a Lamp2 Pillows");
  });

  it("shows for each stance what an action costs, what the clergy says and what follows", async () => {
    const router = await openAt("/factions/Faction_Reed#stances");
    // 12 and 2 for the first of the Moths, and this stance halves it.
    expect(cells("Hush")).toEqual([
      "7 IdeasApplaudedTarget City:+3 Naps on Village+4 Dreams on Village" +
        "All your Cities and Camps, 4 turns:Sulking: −1 Songs25% chance of an event in the Council",
      "Frowned UponNot available",
    ]);
    expect(cells("Wave")).toEqual(["20 CopperShrugged At+2 Hands", "20 CopperApplauded"]);
    expect(page().getByRole("rowheader", { name: /^Hush/ })).toHaveTextContent("Length of a Hush: 10 turns, Chance that somebody snores: 80%");
    expect(page().getByText(/Before the first stance/)).toHaveTextContent("Nobody may do anything yet.");
    expect(page().getByText("Sulking:").closest("p")).toHaveTextContent("Sulking: It passes.");
    expect(page().getByText("All Ideas of an evening go into it.")).toBeVisible();

    await press(within(page().getByRole("group", { name: "Moths" })).getByRole("button", { name: "One more" }));
    expect(router.state.location.search).toBe("?level=2");
    expect(cells("Hush")[0]).toContain("8 Ideas");
    expect(cells("Wave")[0]).toContain("20 Copper");
    expect(page().getByRole("rowheader", { name: /^Hush/ })).toHaveTextContent("Length of a Hush: 15 turns, Chance that somebody snores: 60%");

    // What a status does stands once, below the table. The way there leaves the level alone.
    await press(within(page().getByRole("row", { name: /^Hush / })).getByRole("link", { name: "Sulking" }));
    expect(page().getByText("Sulking:").closest("p")).toHaveFocus();
    expect(cells("Hush")[0]).toContain("8 Ideas");
  });

  it("goes as high as the faction can get, and keeps the keyboard at the button of the last step", async () => {
    const router = await openAt("/factions/Faction_Reed?level=99");
    const level = within(page().getByRole("group", { name: "Moths" }));
    expect(level.getByRole("status")).toHaveTextContent(/^2$/);
    expect(cells("Hush")[0]).toContain("8 Ideas");
    const [less, more] = level.getAllByRole("button");
    expect(more).toHaveAttribute("aria-disabled", "true");
    await press(more);
    expect(router.state.location.search).toBe("?level=99");

    await press(less);
    expect(level.getByRole("status")).toHaveTextContent(/^1$/);
    expect(less).toHaveAttribute("aria-disabled", "true");
    expect(less).toHaveFocus();
    await press(less);
    expect(level.getByRole("status")).toHaveTextContent(/^1$/);
  });

  it("puts together what lasts equally long after an action", async () => {
    const [hush] = reedFolk.stances[0].forms[0].actions;
    const status = (name: string, turns?: number) => ({
      status: { kind: "status", key: name, name } as const,
      on: "settlements" as const,
      turns,
      effects: [],
    });
    hush.then = [status("Dizzy", 4), status("Hoarse"), status("Sleepy", 1), status("Yawning", 4)];
    await openAt("/factions/Faction_Reed");
    expect(cells("Hush")[0]).toContain(
      "All your Cities and Camps, 4 turns:DizzyYawningAll your Cities and Camps:HoarseAll your Cities and Camps, 1 turn:Sleepy",
    );
  });

  it("says that a plain amount of what a City makes comes every turn", async () => {
    const [hush] = reedFolk.stances[0].forms[0].actions;
    hush.then[0].effects = [
      { text: [{ text: "-5 " }, { icon: "ScienceColored" }, { text: "Science per Moth" }] },
      { text: [{ text: "+50% " }, { icon: "ScienceColored" }, { text: "Science" }] },
    ];
    await openAt("/factions/Faction_Reed");
    expect(cells("Hush")[0]).toContain("Sulking: −5 Science per Moth each turn, +50% Science");
    expect(cells("Hush")[0]).not.toContain("+50% Science each turn");
  });

  it("shows one stance at a time on a phone", async () => {
    onPhone();
    const router = await openAt("/factions/Faction_Reed");
    expect(cells("Hush")).toHaveLength(1);
    expect(button("Hushed")).toHaveAttribute("aria-pressed", "true");
    await press(button("Loud"));
    expect(cells("Hush")).toEqual(["Frowned UponNot available"]);
    expect(router.state.location.search).toBe("?stance=Loud");
  });

  it("says of each stance how it comes about, what is so in it alone, and what it can become", async () => {
    const [hushed, loud] = reedFolk.stances;
    const line = (text: string) => ({ text: [{ text }] });
    hushed.forms[0].effects = [line("+1 Lamp Cap"), line("-10% Labour cost"), line("+2 Yawns")];
    loud.forms[0].effects = [line("+3 Lamp Cap"), line("+2 Yawns")];
    // An answer that has the name of the stance itself needs no words.
    loud.forms[0].openedBy = [
      { quest: { kind: "quest", key: "Quest_First", name: "First Light" }, sometimes: false },
      { quest: loud.forms[0].openedBy[0].quest, answer: "Loud", sometimes: false },
      { quest: hushed.forms[1].openedBy[0].quest, answer: "Loud", sometimes: true },
    ];
    hushed.forms[1].effects = [line("+4 Lamp Cap"), line("+2 Yawns")];
    await openAt("/factions/Faction_Reed");
    const stances = within(document.getElementById("stances")!.closest("section, details")!);
    expect(beside("Hushed", stances)).toBe("after “Blow it out” in Lights Out, or after “Blow it out” in Hush Now+1 Lamp Cap−10% Labour cost");
    expect(beside("Loud", stances)).toBe("comes by itself with First Light, or chosen in Lights Out, sometimes in Hush Now+3 Lamp Cap");
    expect(beside("All stances", stances)).toBe("+2 Yawns");

    const later = page().getByText(/^Later forms/).closest("details");
    expect(wordsOf(later)).toContain("Hushed, sometimes after “Sit in the dark” in Hush Now+4 instead of +1: Lamp CapNo longer: −10% Labour cost");
    // Its price is no longer halved, so all of it stands here.
    expect(wordsOf(later)).toContain("Hush14 IdeasApplaudedAll your Cities and Camps, 2 turns:Sulking: −1 Songs");
    // This one keeps its price, so only what changes stands here.
    expect(wordsOf(later)).toContain("WaveNo longer: +2 Hands");
  });

  it("says of an action in a later form only what changes", async () => {
    const [first, later] = reedFolk.stances[0].forms;
    const [hush, wave] = structuredClone(first.actions);
    hush.gives[0].text = [{ text: "+5 Naps on Village" }];
    hush.then = [];
    later.actions = [hush, wave];
    await openAt("/factions/Faction_Reed");
    const changed = page().getByRole("heading", { level: 5, name: "Hush" }).parentElement;
    expect(wordsOf(changed)).toBe("HushTarget City:+5 instead of +3: Naps on Village25% chance of an event in the CouncilNo longer: Sulking");
    expect(page().queryByRole("heading", { level: 5, name: "Wave" })).not.toBeInTheDocument();
  });

  it("has prices, a seat and words of its own", async () => {
    reedFolk.ownSeats = [{ name: "Reed Seat", text: "Only the Reed Folk can have it." }];
    reedFolk.prices[0].changedBy.push({ by: { kind: "technology", key: "Tech_Rope", name: "Rope Trick" }, how: "other", amount: null });
    const commandment = { kind: "term", key: "GameHolyCommandment", name: "Commandment" } as const;
    reedFolk.terms.push({ ref: commandment, text: [{ text: "Comes with an Era." }] });
    await openAt("/factions/Faction_Reed#words");
    expect(part("Prices")).toContain("Changed by Sulking (a status, −50%), Rope Trick (a technology, by how much is not known).");
    expect(beside("Reed Seat")).toBe("Only the Reed Folk can have it.");
    // The game says something untrue about this one.
    expect(part("Glossary")).not.toContain("Commandment");
    // The place in the address opens what is folded.
    const words = page().getByRole("heading", { name: /^Glossary/ });
    expect(words).toHaveFocus();
    expect(words.closest("details")).toHaveAttribute("open");
    expect(part("Glossary")).toContain("Murmur The Reed Folk talk like this near a wick.");
  });

  it("leaves out what a faction does not have", async () => {
    Object.assign(reedFolk, { affinityEffects: [], stances: [], actions: [], prices: [], terms: [] });
    await openAt("/factions/Faction_Reed?all=1");
    const own = [...contents().getByRole("link", { name: "Unique" }).closest("li")!.querySelectorAll("a")].map(wordsOf);
    expect(own).toEqual(["Unique", "Traits 5", "Not available 1", "AI behavior"]);
    expect(page().queryByRole("heading", { name: /^(Faction powers|Stances|Prices|Glossary)/ })).not.toBeInTheDocument();
    expect(page().queryByText("Affinity", { selector: "small" })).not.toBeInTheDocument();
  });
});
