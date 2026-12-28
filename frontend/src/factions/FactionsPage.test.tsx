import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { factions } from "@/game/answers/factions";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import type { MajorFactionAnswer } from "@/game/factionTypes";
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
    expect(page().getByRole("status")).toHaveTextContent("Loading Reed Folk");
    expect(others().getByRole("link", { name: "Reed Folk" })).toHaveAttribute("aria-current", "page");

    await act(async () => answer(Response.json(reedFolk)));
    expect(page().queryByRole("status")).not.toBeInTheDocument();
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
    expect(part("Story")).toBe("Story 1 Lights Out2 Hush Now, Bang the DrumBeside it A Lost SlipperA chapter with several quests takes one of them, by your choices.");
    expect(page().getByRole("link", { name: "Lights Out" })).toHaveAttribute("href", expect.stringMatching(/^\/quests\//));
    expect(beside("Moody")).toBe("Never says why.");
    expect(part("Lore")).toContain("Leader: Old Rushes");
  });
});
