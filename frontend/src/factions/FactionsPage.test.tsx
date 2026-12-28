import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import type { FactionAction, MajorFactionAnswer } from "@/game/factionTypes";
import { forgetAll } from "@/game/load";

vi.mock("@/pages/CodexPage", () => ({ default: () => <main>The old Codex</main> }));

/** What the server says about one faction. */
const answers = vi.fn<(key: string) => Response | Promise<Response>>();
let reedFolk: MajorFactionAnswer;
/** The place a reader has scrolled to. */
let reached: string | undefined;

beforeEach(() => {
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
  answers.mockReset().mockImplementation((key) => Response.json({ ...reedFolk, ref: { ...reedFolk.ref, key } }));
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/info") return Response.json(info);
    return path === "/factions" ? Response.json(factions) : answers(path.replace("/factions/", ""));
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
/** What stands beside a name. */
const beside = (name: string) => wordsOf(page().getByText(name, { selector: "dt, dt *" }).closest("div")?.querySelector("dd"));
/** The words of a part of the page with its heading. */
const part = (name: string) => wordsOf(page().getByRole("heading", { name: new RegExp(`^${name}( \\d+)?$`) }).closest("section, details"));
/** The groups of the list of all factions, with what is in them. */
const groups = () =>
  page()
    .getAllByRole("heading", { level: 2 })
    .map((heading) => [wordsOf(heading), ...within(heading.closest("section")!).getAllByRole("link").map((link) => link.querySelector("strong")?.textContent)]);

describe("the list of all factions", () => {
  it("groups them, says what each one does, and opens one with a press anywhere on its row", async () => {
    const router = await openAt("/factions");
    expect(groups()).toEqual([
      ["Mild 1", "Lantern Guild"],
      ["Hard 2", "Owl Court", "Reed Folk"],
    ]);
    const owls = page().getByRole("link", { name: /Owl Court/ });
    expect(wordsOf(owls)).toBe("Owl CourtJudgesA version of the Reed FolkWatches.");

    await press(page().getByText("Turns light off."));
    expect(router.state.location.pathname).toBe("/factions/Faction_Reed");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
  });

  it("has the faction of My game first", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: { key: "Faction_Reed", name: "Reed Folk" } }));
    await openAt("/factions");
    expect(groups()).toEqual([
      ["Your faction Hard", "Reed Folk"],
      ["Mild 1", "Lantern Guild"],
      ["Hard 1", "Owl Court"],
    ]);
  });

  it("also stands at an address that no faction has, and sends a minor faction to its page", async () => {
    await openAt("/factions/Faction_Nobody");
    expect(screen.getByRole("alert")).toHaveTextContent("No faction has this address");
    expect(groups()).toHaveLength(2);
    expect(answers).toHaveBeenCalledTimes(1);

    const router = await openAt("/factions/Minor_Marsh");
    expect(router.state.location.pathname + router.state.location.search).toBe("/codex?category=minorfactions&entry=Minor_Marsh");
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

  it("can be asked for again when it could not be loaded", async () => {
    answers.mockResolvedValueOnce(new Response(null, { status: 500 }));
    const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: ["/factions/Faction_Reed"] });
    await act(async () => render(<RouterProvider router={router} />));
    expect(await screen.findByRole("alert")).toHaveTextContent("The factions could not be loaded.");
    await press(button("Try again"));
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Reed Folk");
  });

  it("lists its parts, and goes to one with the keyboard", async () => {
    const router = await openAt("/factions/Faction_Reed");
    const places = contents().getAllByRole("link");
    // Whatever is in the list is on the page.
    for (const place of places) expect(document.querySelector(place.getAttribute("href")!.replace(/^.*#/, "#"))).toBeInTheDocument();
    expect(places.map(wordsOf)).toEqual(expect.arrayContaining(["How it plays", "You start with", "Cannot have 1", "Traits 5", "Lore"]));

    contents().getByRole("link", { name: "Cannot have 1" }).focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(router.state.location.hash).toBe("#cannot-have");
    // What was folded is open, and the keyboard goes on there.
    expect(screen.getByRole("heading", { name: /^Cannot have/ })).toHaveFocus();
    expect(page().getByRole("link", { name: "Lamp Post" }).closest("details")).toHaveAttribute("open");
  });

  it("goes from faction to faction, and stays at the part a reader has reached", async () => {
    const router = await openAt("/factions/Faction_Reed");
    await press(others().getByRole("link", { name: "Owl Court" }));
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Owl");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Owl Court");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(contents().getByRole("link", { name: "How it plays" })).toHaveAttribute("aria-current", "location");

    reached = "traits";
    await act(async () => window.dispatchEvent(new Event("scroll")));
    expect(contents().getByRole("link", { name: "Traits 5" })).toHaveAttribute("aria-current", "location");
    await press(others().getByRole("link", { name: "Lantern Guild" }));
    expect(router.state.location.pathname + router.state.location.hash).toBe("/factions/Faction_Lantern#traits");
    expect(await screen.findByRole("heading", { name: "Traits 5" })).toHaveFocus();
    await act(async () => router.navigate(-1));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Owl Court");
  });

  it("has the two lists as buttons on a phone, and closes them again", async () => {
    onPhone();
    await openAt("/factions/Faction_Reed");
    expect(screen.queryByRole("navigation", { name: "Factions" })).not.toBeInTheDocument();
    await press(button(/^Reed Folk/));
    expect(others().getByRole("link", { name: "← All factions" })).toBeInTheDocument();
    await act(async () => userEvent.keyboard("{Escape}"));
    expect(screen.queryByRole("navigation", { name: "Factions" })).not.toBeInTheDocument();
    expect(button(/^Reed Folk/)).toHaveFocus();

    await press(button("On this page: How it plays"));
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

    await press(button("◆ Your faction"));
    expect(kept().faction.key).toBe("Faction_Reed");
    // It opens the place where the faction can be changed.
    const panel = within(screen.getByRole("region", { name: "My game" }));
    expect(await panel.findByRole("button", { name: "Reed Folk" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("what a faction is", () => {
  const ref = (kind: "hero" | "unit" | "unitClass" | "technology" | "improvement", name: string) => ({ kind, key: name, name });

  it("starts with a hero, an army and technologies", async () => {
    const moth = { ref: ref("unit", "Moth"), unitClass: ref("unitClass", "Flying"), tier: 0, health: 30, fromTheStart: true };
    reedFolk.startsWith = [ref("hero", "Old Gran"), ref("unit", "Moth"), ref("unit", "Moth"), ref("unit", "Newt")];
    reedFolk.heroes = [{ ref: ref("hero", "Old Gran"), heroClass: "Singer", unitClass: ref("unitClass", "Ranged"), health: 9, traits: [] }];
    reedFolk.units = [moth, { ...moth, ref: ref("unit", "Newt"), health: null }];
    await openAt("/factions/Faction_Reed");
    expect(beside("Hero")).toBe("Old Gran Singer, Ranged");
    expect(beside("Units")).toBe("2 Moth Flying, 30 Health · Newt Flying, Health not known");
    // The trait gives it, so it does not stand among the traits as well.
    expect(beside("Rope")).toContain("Knows how to tie a knot");
    expect(page().queryByText("Born with Rope")).not.toBeInTheDocument();
    expect(page().getByText(/The first choice/)).toHaveTextContent("The first choice, by the speed of the game: Night turn 5");
  });

  it("says what a technology of its own opens where the trait has no words", async () => {
    const rope = reedFolk.traits.find(({ gives }) => gives.length > 0)!;
    rope.effects = [];
    reedFolk.technologies = [{ ref: rope.gives[0], era: 1, opens: [ref("improvement", "Hammock")], gives: [], effects: [] }];
    await openAt("/factions/Faction_Reed");
    expect(beside("Rope")).toBe("Opens Hammock");
  });

  it("has traits, with what the game hides, gets wrong or does not explain", async () => {
    reedFolk.traits.push({ ref: { kind: "trait", key: "Trait_Odd", name: "Odd Smell" }, effects: [], gives: [], statuses: [] });
    await openAt("/factions/Faction_Reed");
    expect(beside("Whispers")).toBe("They hear everything.+2 EarsAdds an effect to Reed Torch:+1 Whisper per Moth");
    expect(beside("Moss Beds")).toBe("The game does not show this:+3 Moss on Beds");
    expect(beside("Cold Feet")).toContain("+10 Moss per Boot on Beds, +5 Damp per Boot on BedsThe game's tooltip says: 15 Moss per Boot");
    expect(beside("Cold Feet")).toContain("Sulking−1 Songs");
    expect(beside("Odd Smell")).toBe("Not known");
  });

  it("cannot have some things, and says so when it can have everything", async () => {
    await openAt("/factions/Faction_Reed");
    expect(part("Cannot have")).toContain("Cannot have 1 of the technologies and buildings that most factions have: Lamp Post");
    expect(part("Cannot have")).toContain("the 1 improvements that peoples open stay closed");

    reedFolk.cannotHave = { count: 0, technologies: [], buildings: [], openedByPeoples: [] };
    await press(others().getByRole("link", { name: "Lantern Guild" }));
    expect(page().getByText(/^Closed to them:/).closest("p")).toHaveTextContent("no technology or building that most others have");
    expect(contents().queryByRole("link", { name: /^Cannot have/ })).not.toBeInTheDocument();
  });

  it("has a story, a way to be played by the computer, and lore", async () => {
    await openAt("/factions/Faction_Reed");
    expect(part("Story")).toBe("Story 1 Lights Out2 Hush Now or Bang the DrumBeside it A Lost SlipperWhere a chapter has several quests, your choices decide which one comes.");
    expect(page().getAllByRole("link", { name: "Lights Out" }).at(-1)).toHaveAttribute("href", expect.stringMatching(/^\/quests\//));
    expect(beside("Moody")).toBe("Never says why.");
    expect(part("Lore")).toContain("Leader: Old Rushes");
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
  });

  it("shows what each step of a gauge opens, with its price, and the actions in that order", async () => {
    const bow = action("Bow", [{ amount: "0", currency: influence }], "3");
    const chant = action("Chant", [
      { amount: "5 + 1000 × Choirs", currency: influence, rises: { base: 1005, by: [{ amount: 1000, per: "Choir" }], most: 9000 } },
    ]);
    reedFolk.stances = [];
    reedFolk.actions = [chant, bow];
    reedFolk.gauges = [
      {
        name: "Quiet",
        unit: "Pillows",
        lost: [{ text: "Somebody laughed." }],
        steps: [
          { number: 1, at: "2", opens: [bow.ref], effects: [{ text: [{ text: "+1 Yawn" }] }] },
          { number: 2, at: "1000", opens: [chant.ref, { kind: "unit", key: "Owl", name: "Owl" }], effects: [] },
        ],
      },
    ];
    await openAt("/factions/Faction_Reed");
    expect(part("Quiet")).toContain("2 PillowsOpens Bow (free, again after 3 turns)+1 Yawn");
    expect(part("Quiet")).toContain("1,000 PillowsOpens Chant (1,005 Influence, +1,000 for each Choir, at most 9,000), Owl");
    expect(part("Quiet")).toContain("A step can be lost again: Somebody laughed.");
    expect(page().getAllByRole("rowheader").map(wordsOf)).toEqual(["BowDoes the Bow.", "ChantDoes the Chant."]);
    expect(cells("Bow")).toEqual(["Free", "3 turns"]);
    expect(cells("Chant")).toEqual(["1,005 Influence, +1,000 for each Choir, at most 9,000", "No wait"]);
  });

  it("says what a gauge counts in the words of the glossary where its numbers have no unit", async () => {
    const steps = [{ number: 1, at: "2", opens: [], effects: [] }];
    reedFolk.gauges = [{ name: "Murmur", unit: null, steps }];
    await openAt("/factions/Faction_Reed");
    expect(wordsOf(document.getElementById("gauge")?.closest("section"))).toBe("Murmur 1The Reed Folk talk like this near a wick.2");
  });

  it("shows for each stance what an action costs, what the clergy says and what follows", async () => {
    const router = await openAt("/factions/Faction_Reed");
    // 12 and 2 for the first of the Moths, and this stance halves it.
    expect(cells("Hush")).toEqual([
      "7 IdeasApplaudedIn all your Cities and Camps, for 4 turns:Sulking: −1 Songs25% chance of an event in the Council",
      "Frowned UponYou cannot use it",
    ]);
    expect(cells("Wave")).toEqual(["20 CopperShrugged AtNothing follows", "20 CopperApplaudedNothing follows"]);
    expect(page().getByText(/Before the first stance/)).toHaveTextContent("Nobody may do anything yet.");
    expect(page().getByText("Sulking:").closest("p")).toHaveTextContent("Sulking: It passes.");
    expect(page().getByText("All Ideas of an evening go into it.")).toBeVisible();

    await press(within(page().getByRole("group", { name: "Moths" })).getByRole("button", { name: "One more" }));
    expect(router.state.location.search).toBe("?level=2");
    expect(cells("Hush")[0]).toContain("8 Ideas");
    expect(cells("Wave")[0]).toContain("20 Copper");

    // What a status does stands once, below the table. The way there leaves the level alone.
    await press(within(page().getByRole("row", { name: /^Hush / })).getByRole("link", { name: "Sulking" }));
    expect(page().getByText("Sulking:").closest("p")).toHaveFocus();
    expect(cells("Hush")[0]).toContain("8 Ideas");
  });

  it("says that a plain amount of what a City makes comes every turn", async () => {
    const [hush] = reedFolk.stances[0].forms[0].actions;
    hush.then[0].effects = [
      { text: [{ text: "-5 " }, { icon: "ScienceColored" }, { text: "Science per Moth" }] },
      { text: [{ text: "+50% " }, { icon: "ScienceColored" }, { text: "Science" }] },
    ];
    await openAt("/factions/Faction_Reed");
    expect(cells("Hush")[0]).toContain("Sulking: −5 Science per Moth each turn · +50% Science");
    expect(cells("Hush")[0]).not.toContain("+50% Science each turn");
  });

  it("shows one stance at a time on a phone", async () => {
    onPhone();
    const router = await openAt("/factions/Faction_Reed");
    expect(cells("Hush")).toHaveLength(1);
    expect(button("Hushed")).toHaveAttribute("aria-pressed", "true");
    await press(button("Loud"));
    expect(cells("Hush")).toEqual(["Frowned UponYou cannot use it"]);
    expect(router.state.location.search).toBe("?stance=Loud");
  });

  it("puts the stances side by side, and says how each comes about and what it can become", async () => {
    const [hushed, loud] = reedFolk.stances;
    const line = (text: string) => ({ text: [{ text }] });
    hushed.forms[0].effects = [line("+1 Lamp Cap"), line("-10% Labour cost"), line("+2 Yawns"), line("-50% on Hush Empire Project cost")];
    loud.forms[0].effects = [line("+3 Lamp Cap"), line("+2 Yawns")];
    loud.forms[0].openedBy.unshift({ quest: { kind: "quest", key: "Quest_First", name: "First Light" }, sometimes: false });
    hushed.forms[1].effects = [line("+4 Lamp Cap"), line("+2 Yawns")];
    await openAt("/factions/Faction_Reed");
    expect(cells("Lamp Cap")).toEqual(["+1", "+3"]);
    expect(cells("Labour cost")).toEqual(["−10%", "None"]);
    expect(cells("Chosen in")).toEqual([
      "“Blow it out” in Lights Out“Blow it out” in Hush Now",
      "comes by itself with First Light“Hit the drum” in Lights Out",
    ]);
    expect(page().getByText(/The same in all of them/)).toHaveTextContent("+2 Yawns");
    // The price of the action has it already.
    expect(page().queryByText(/Empire Project cost/)).not.toBeInTheDocument();

    const later = page().getByText("What a stance can become later in the story").closest("details");
    expect(wordsOf(later)).toContain("Hushed, sometimes after “Sit in the dark” in Hush Now+4 instead of +1: Lamp CapNo longer: −10% Labour cost");
    // Its price is no longer halved, so all of it stands here.
    expect(wordsOf(later)).toContain("Hush14 IdeasApplaudedIn all your Cities and Camps, for 2 turns:Sulking: −1 Songs");
    expect(wordsOf(later)).not.toContain("Wave");
  });

  it("has prices, a seat and words of its own", async () => {
    reedFolk.ownSeats = [{ name: "Reed Seat", text: "Only the Reed Folk can have it." }];
    reedFolk.prices[0].changedBy.push({ by: { kind: "technology", key: "Tech_Rope", name: "Rope Trick" }, how: "other", amount: null });
    await openAt("/factions/Faction_Reed#words");
    expect(part("Prices of its own")).toContain("Changed by Sulking (a status, −50%), Rope Trick (a technology, by how much is not known).");
    expect(beside("Reed Seat")).toBe("Only the Reed Folk can have it.");
    // The place in the address opens what is folded.
    const words = page().getByRole("heading", { name: /^Its own words/ });
    expect(words).toHaveFocus();
    expect(words.closest("details")).toHaveAttribute("open");
    expect(part("Its own words")).toContain("MurmurThe Reed Folk talk like this near a wick.");
  });

  it("leaves out what a faction does not have", async () => {
    Object.assign(reedFolk, { affinityEffects: [], stances: [], actions: [], prices: [], terms: [] });
    await openAt("/factions/Faction_Reed");
    expect(contents().queryByRole("link", { name: "Its own systems" })).not.toBeInTheDocument();
    expect(page().queryByRole("heading", { name: "Its own systems" })).not.toBeInTheDocument();
  });
});
