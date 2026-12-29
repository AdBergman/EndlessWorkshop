import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { event as storm } from "@/game/answers/event";
import { events } from "@/game/answers/events";
import { info } from "@/game/answers/info";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import type { EventAnswer, EventRow } from "@/game/eventTypes";
import { forgetAll } from "@/game/load";
import type { Outcome, TalkPage } from "@/game/questTypes";
import type { Ref } from "@/game/types";
import { rowsOf } from "@/parts/rowsOf";

const reed: Ref = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" };
const owl: Ref = { kind: "majorFaction", key: "Faction_Owl", name: "Owl Court" };

const [visit, stormRow] = events.events;
const [hide, dance] = stormRow.answers;
const outcome: Outcome = { sort: "health", things: [], names: [], does: [], opens: [], gain: false };
/** An event with one answer that nobody has to pay for. */
const fair: EventRow = {
  ...stormRow,
  ref: { kind: "narrativeEvent", key: "Event_Fair", name: "The Fair" },
  notFor: [],
  answers: [{ ...hide, word: "Go", notFor: [] }],
};

let rows: EventRow[];
let one: EventAnswer;

beforeAll(() => import("./EventPage"));
beforeEach(() => {
  forgetAll();
  localStorage.clear();
  rows = [visit, stormRow, fair];
  one = storm;
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/events") return Response.json({ events: rows });
    if (path === `/events/${one.ref.key}`) return Response.json(one);
    if (path === "/quests") return Response.json(quests);
    if (path === "/info") return Response.json(info);
    return path.startsWith("/quests/stories/") ? Response.json(questStory) : new Response(null, { status: 404 });
  });
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "*", element: <AppRoutes /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  await screen.findByRole("main");
  await waitFor(() => expect(screen.queryByText(/^Loading/)).not.toBeInTheDocument());
  return router;
}

const press = (target: Element) => act(async () => userEvent.click(target));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const page = () => within(screen.getByRole("main"));
const button = (name: string) => page().getByRole("button", { name });
const addressOf = ({ state: { location } }: Awaited<ReturnType<typeof openAt>>) => location.pathname + location.search + location.hash;
const groups = () => page().getAllByRole("rowheader").filter(({ id }) => id.startsWith("heading-")).map(wordsOf);
const rowOf = (name: string) => page().getByRole("link", { name }).closest("tr")!;
const answersIn = (name: string) => within(rowOf(name)).getAllByRole("listitem").map(wordsOf);
/** What stands under the choices. */
const facts = () => wordsOf(page().getByText("Trigger:").closest("div"));
/** What a card of an event says. */
const card = (name: string) => wordsOf(page().getByRole("region", { name }));

describe("all events", () => {
  it("stand under what lets them come, with everything that their answers do, and the losses first", async () => {
    rows = [visit, { ...stormRow, answers: [hide, { ...dance, gives: { shown: [...hide.gives.shown, ...dance.gives.shown], notShown: [] } }] }, fair];
    await openAt("/quests?view=events");

    expect(groups()).toEqual(["Start of a turn 2", "Other occasions 1"]);
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("3 events");
    expect(answersIn("The Long Storm")).toEqual([
      "Hide Not for the Lantern Guild and the Reed Folk, only if you have not learned to hide yet, with a table" +
        "Catches moths, too. Fishing Rod, Equipment, Fishers only",
      "Dance −1 Songs Sulking (negative), 5 turns, on the settlement of the event" +
        "An enemy army appears: Heron Catches moths, too. Fishing Rod, Equipment, Fishers only",
    ]);
    expect(wordsOf(rowOf("The Long Storm"))).toMatch(/^The Long StormNot for the Owl CourtHide/);
    expect(wordsOf(rowOf("A Visit"))).toMatch(/^A VisitDoomwraith Influence on a City or Camp fullOnly for the Reed Folk/);
  });

  it("have one line for the same amount of several things, and a copy has each of them", async () => {
    const line = (of: string, target: string) => ({ text: [{ text: "-30 " }, { text: ` ${of} on ${target}`, icon: of }] });
    const does = [line("Food", "City"), line("Dust", "City"), line("Dust", "Camp")];
    rows = [{ ...fair, answers: [{ ...fair.answers[0], gives: { shown: [{ ...outcome, sort: "status", names: ["Rain"], does }], notShown: [] } }] }];
    await openAt("/quests?view=events");

    expect(answersIn("The Fair")[0]).toContain("−30 Food, Dust on City−30 Dust on Camp");
    expect(rowsOf("Events")[1][2]).toContain("−30 Food on City; −30 Dust on City; −30 Dust on Camp; Rain");
  });

  it("say once whom most of them leave out, and in a row only what is different", async () => {
    const event = (name: string, notFor: Ref[]): EventRow => ({ ...fair, ref: { ...fair.ref, key: name, name }, onlyFor: [], notFor });
    rows = [event("One", [owl]), event("Two", [owl]), event("Three", [owl]), event("Four", [owl, reed]), event("Five", [])];
    const router = await openAt("/quests?view=events");

    expect(page().getByText("Not for the Owl Court, unless noted")).toBeInTheDocument();
    const says = ["One", "Four", "Five"].map((name) => wordsOf(rowOf(name).querySelector("th")));
    expect(says).toEqual(["One", "FourAlso not for the Reed Folk", "FiveFor all factions"]);

    await act(async () => router.navigate("/quests?view=events&faction=Faction_Reed"));
    expect(page().queryByText(/unless noted$/)).not.toBeInTheDocument();
  });

  it("can be those that give something that stays, or take something", async () => {
    const router = await openAt("/quests?view=events");
    await press(button("Filters"));
    const filter = (group: string, name: string) => within(page().getByRole("group", { name: group })).getByRole("button", { name });

    await press(filter("Negative effect", "Any 2"));
    expect(addressOf(router)).toBe("/quests?view=events&takes=1");
    expect(filter("Negative effect", "Any 2")).toHaveAttribute("aria-pressed", "true");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("2 of 3 events");
    expect(page().queryByRole("link", { name: "The Fair" })).not.toBeInTheDocument();

    await press(filter("Gain", "Permanent 1"));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("1 of 3 events");
    expect(page().getByRole("link", { name: "The Long Storm" })).toBeInTheDocument();
  });

  it("puts away those that a faction never gets, and says of an answer only what is about that faction", async () => {
    const router = await openAt("/quests?view=events");
    await press(button("Filters"));
    const choose = (name: RegExp) => press(within(page().getByRole("group", { name: "Faction" })).getByRole("button", { name }));

    await choose(/^Owl Court/);
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("1 of 3 events");
    expect(groups().at(-1)).toBe("Not available to the Owl Court 2");
    expect(page().getAllByRole("link", { name: /A Visit|The Long Storm|The Fair/ }).map(wordsOf)).toEqual(["The Fair", "A Visit", "The Long Storm"]);

    await choose(/^Reed Folk/);
    expect(page().queryByText(/^Not available to/)).not.toBeInTheDocument();
    expect(answersIn("The Long Storm")[0]).toMatch(/^Hide Not for the Lantern Guild and the Reed Folk/);
    expect(page().queryByText("Only for the Reed Folk")).not.toBeInTheDocument();

    await press(page().getByRole("link", { name: "Quests" }));
    expect(addressOf(router)).toBe("/quests?faction=Faction_Reed");
    await press(within(page().getByRole("navigation", { name: "Other quests" })).getByRole("link", { name: "Events" }));
    expect(addressOf(router)).toBe("/quests?view=events&faction=Faction_Reed");
  });

  it("have on a phone the words on their buttons, and what one should know before a press", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    await openAt("/quests?view=events");

    // That there are fewer Songs for some turns stands on the page of the event.
    expect(wordsOf(rowOf("The Long Storm"))).toBe(
      "The Long StormNot for the Owl CourtHide (Not for the Lantern Guild and the Reed Folk, only if you have not learned to " +
        "hide yet, with a table) or DanceDance: An enemy army appears: Heron",
    );
  });

  it("warn on a phone of something good that takes something, too", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const line = { text: [{ text: "This Hero cannot have a Pillow." }] };
    const drowsy: Outcome = { ...outcome, sort: "heroTrait", names: ["Drowsy"], does: [line], gain: undefined, mixed: true };
    rows = [{ ...fair, answers: [{ ...fair.answers[0], gives: { shown: [drowsy], notShown: [] } }] }];
    await openAt("/quests?view=events");

    expect(wordsOf(rowOf("The Fair"))).toContain("Go: This Hero cannot have a Pillow. Drowsy (positive and negative)");
  });
});

describe("an event", () => {
  it("opens from its row, and says what the answers do and when it can come", async () => {
    const router = await openAt("/quests?view=events");
    await press(page().getByRole("link", { name: "The Long Storm" }));

    expect(addressOf(router)).toBe("/quests/events/Event_Storm");
    expect(page().getByRole("heading", { level: 1, name: "The Long Storm" })).toHaveFocus();
    expect(page().getByText(/now everybody looks at you/)).toBeInTheDocument();
    expect(card("Hide")).toBe(
      "HideUnder the table, all of you.Not for the Lantern Guild and the Reed Folk." +
        "Only if you have not learned to hide yet, with a table." +
        "EffectCatches moths, too. Fishing Rod, Equipment, Fishers only",
    );
    expect(card("Dance")).toMatch(/An enemy army appears: Heron/);
    const when = "Trigger: Start of a turn, from turn 20, with a councilor with an Oil effect, and something the file does not explain.";
    expect(facts()).toContain(when);
    expect(facts()).toContain("Limit: once per game for each empire.");
    expect(page().getByText("Not for the Owl Court.")).toBeInTheDocument();
    expect(within(page().getByRole("navigation", { name: "Other quests" })).getByRole("link", { current: "page" })).toHaveTextContent("The Long Storm");
  });

  it("says of an answer that nobody gets it, and has no column for it", async () => {
    await openAt("/quests/events/Event_Storm");

    expect(page().getByText(/^Nobody can choose/)).toHaveTextContent(
      "Nobody can choose “Sit in the dark”: it is only for the Owl Court, who never get this event.",
    );
    expect(page().queryByRole("region", { name: "Sit in the dark" })).not.toBeInTheDocument();
  });

  it("says first of all that the faction one plays never gets it", async () => {
    localStorage.setItem("myGame", JSON.stringify({ faction: owl }));
    await openAt("/quests/events/Event_Storm");

    const never = page().getByText("Not for the Owl Court.");
    expect(never.compareDocumentPosition(page().getByRole("region", { name: "Hide" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("says that it can come again", async () => {
    one = { ...storm, once: undefined };
    await openAt("/quests/events/Event_Storm");

    expect(facts()).toContain("Limit: comes again after the other events of its kind.");
  });

  it("says whose words they are, and that not everybody hears them", async () => {
    const [words] = storm.question;
    one = { ...storm, question: [{ ...words, by: { role: "person", name: "Old Pike" }, onlyFor: [reed], onlyIf: { text: "with a boat" } }] };
    await openAt("/quests/events/Event_Storm");

    expect(page().getByText("Old Pike").parentElement).toHaveTextContent(/Only for the Reed Folk, not always said$/);
  });

  it("says who can trigger it", async () => {
    one = { ...storm, moment: "council", broughtBy: [reed], comes: undefined };
    await openAt("/quests/events/Event_Storm");

    expect(facts()).toContain("Trigger: Faction action.");
    expect(facts()).toContain("Only the Reed Folk can trigger it.");
  });

  it.each<[string, Partial<Outcome>]>([
    ["Your loudest councilor loses the seat", { sort: "councilorLost", where: "your loudest councilor" }],
    ["1 Unit of the lost army dies", { sort: "unitDies", where: "the lost army" }],
    ["−50% Health for the lost army", { sort: "health", amount: { value: -50, percent: true }, where: "the lost army" }],
    ["100 Health refilled for the lost army", { sort: "health", amount: { value: 100 }, gain: true, where: "the lost army" }],
    ["The wet tile becomes sterile", { sort: "tileSterile", where: "the wet tile" }],
    ["You lose the Notable Old Pike permanently", { sort: "notableLost", where: "Old Pike" }],
    [
      "You lose the Notable Old Pike permanently Lost with it, in the Council: +2 Lamps",
      { sort: "notableLost", where: "Old Pike", does: [{ text: [{ text: "+2 Lamps" }] }] },
    ],
    ["You lose the old Notable permanently", { sort: "notableLost", where: "the old Notable" }],
    ["A new Camp or City at the wet tile", { sort: "settlement", where: "the wet tile" }],
  ])("has words for what no quest does: %s", async (words, what) => {
    one = { ...storm, answers: [{ ...dance, gives: { shown: [{ ...outcome, ...what }], notShown: [] } }] };
    await openAt("/quests/events/Event_Storm");

    expect(card("Dance")).toBe(`DanceEffect${words}`);
  });

  it("says that no event has the address, and leads to all of them", async () => {
    const router = await openAt("/quests/events/Event_Nowhere");

    expect(page().getByRole("alert")).toHaveTextContent("No event has this address. All events");
    expect(document.title).toBe("No such event | Endless Legend 2");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    await press(page().getByRole("link", { name: "All events" }));
    expect(addressOf(router)).toBe("/quests?view=events");
  });

  it("without a name is the list of all", async () => {
    expect(addressOf(await openAt("/quests/events"))).toBe("/quests?view=events");
  });
});

describe("the dialogue of an event", () => {
  const says = (text: string, more: Partial<TalkPage> = {}): TalkPage => ({ ...storm.opening[0], text: [{ text }], ...more });
  /** What stands there: what is said, line by line. */
  const said = () => [...screen.getByRole("main").querySelectorAll("article p")].map(wordsOf);

  it("goes on below the buttons with what follows the answer, and Back leaves it", async () => {
    const router = await openAt("/quests?view=events");
    await press(page().getByRole("link", { name: "The Long Storm" }));
    await press(page().getByRole("link", { name: "Dialogue" }));
    expect(said()).not.toContain("It is dark down here.");

    await press(button("Hide"));
    expect(addressOf(router)).toBe("/quests/events/Event_Storm?mode=lore");
    expect(button("Hide")).toHaveAttribute("aria-pressed", "true");
    expect(said()).toContain("It is dark down here.");
    expect(document.activeElement).toHaveTextContent("It is dark down here.");

    await act(async () => router.navigate(-1));
    expect(addressOf(router)).toBe("/quests/events/Event_Storm");
  });

  it("is read as one faction, if they do not see the same", async () => {
    one = { ...storm, notFor: [], opening: [says("Drip."), says("Our reeds!", { onlyFor: [reed] })] };
    await openAt("/quests/events/Event_Storm?mode=lore");
    expect(said()).toContain("Our reeds!");

    await act(async () => userEvent.selectOptions(page().getByRole("combobox", { name: "Read as" }), "Another faction"));
    expect(said()).toContain("Drip.");
    expect(said()).not.toContain("Our reeds!");
  });

  it("names the advisor of the faction it is read as, if the answer has the name", async () => {
    const by: TalkPage["by"] = { role: "advisor" };
    one = {
      ...storm,
      notFor: [],
      opening: [says("Listen.", { by }), says("Our reeds!", { by: { ...by, name: "Reed Mother" }, onlyFor: [reed] }), says("Hush.", { by })],
    };
    await openAt("/quests/events/Event_Storm?mode=lore");
    const speakers = () => [...screen.getByRole("main").querySelectorAll("article strong")].map(wordsOf);
    expect(speakers()).toEqual(["Reed Mother"]);

    await act(async () => userEvent.selectOptions(page().getByRole("combobox", { name: "Read as" }), "Another faction"));
    expect(speakers()).toEqual(["Your advisor"]);
  });
});
