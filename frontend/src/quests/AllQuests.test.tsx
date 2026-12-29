import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { info } from "@/game/answers/info";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { forgetAll } from "@/game/load";
import type { Outcome, QuestRow, QuestTask } from "@/game/questTypes";

/** What the server says about all quests. */
const answered = vi.fn<() => Response>();
let others: QuestRow[];

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  others = structuredClone(quests.others);
  answered.mockReset().mockImplementation(() => Response.json({ ...quests, others }));
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return answered();
    if (path === "/info") return Response.json(info);
    const story = quests.stories.find(({ faction }) => path === `/quests/stories/${faction.key}`);
    if (story) return Response.json({ ...questStory, faction: story.faction });
    return path.startsWith("/quests/") ? Response.json(quest) : new Response(null, { status: 404 });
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
  await loaded();
  return router;
}

async function loaded() {
  await screen.findByRole("main");
  await waitFor(() => expect(screen.queryByText(/^Loading/)).not.toBeInTheDocument());
}

const onPhone = () =>
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

const press = (target: Element) => act(async () => userEvent.click(target));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const page = () => within(screen.getByRole("main"));
const addressOf = ({ state: { location } }: Awaited<ReturnType<typeof openAt>>) => location.pathname + location.search + location.hash;
const row = (name: string | RegExp) => page().getAllByRole("link", { name })[0].closest("tr")!;
/** What a quest says, one for each of its tasks. */
const tasksOf = (name: string) => within(row(name)).getAllByRole("listitem").map(wordsOf);
const table = () => within(page().getByRole("table", { name: "Quests" }));
const groups = () => table().getAllByRole("rowheader").filter(({ id }) => id.startsWith("heading-")).map(wordsOf);
const names = () => table().getAllByRole("link").filter((link) => "opens" in link.dataset).map(wordsOf);
/** All stories and the other kinds, at the left. */
const list = () => within(page().getByRole("complementary", { name: "Quest list" }));

const [village] = quests.others.filter(({ group }) => group === "village");
const [curiosity] = quests.others.filter(({ group }) => group === "curiosity");
const [{ tasks }] = curiosity.answers;
const pacification = village.answers[0].gives!.shown[0];
const amount: Outcome = { ...pacification, sort: "experience", things: [], names: [], where: undefined, amount: { value: 40 }, gain: true };
const task = (words: string, shown: Outcome[], more: Partial<QuestTask> = {}): QuestTask => ({
  ...tasks[0],
  atOnce: undefined,
  objective: [{ text: words }],
  numbers: [],
  gives: { shown, notShown: [] },
  ...more,
});

it("a link to how quests work opens it, and nothing moves the page to its top after that", async () => {
  const router = await openAt("/quests?view=events");
  const toTop = vi.spyOn(Element.prototype, "scrollTop", "set");
  await act(async () => router.navigate("/quests?explain=quests"));
  expect(screen.getByRole("button", { name: "How these quests work" })).toHaveFocus();
  expect(toTop).not.toHaveBeenCalled();
  toTop.mockRestore();
});

describe("the way in to the quests", () => {
  it("has the story of every faction, and the other quests by where they come from", async () => {
    const router = await openAt("/quests");

    expect(list().getAllByRole("link").map(wordsOf)).toEqual([
      "All quests 17",
      "Lantern Guild",
      "Owl Court",
      "Reed Folk",
      "World Quests 2",
      "Pacification Quests 2",
      "Events",
    ]);
    // The game of the tests has no quest of Saiadha's Awakening.
    expect(groups()).toEqual([
      "Stories 3 One for each faction, with its first objective",
      "World Quests 2 From Curiosities and Heroes of the world",
      "Pacification Quests 2 From villages, for a Parley",
    ]);

    await press(list().getByRole("link", { name: "Owl Court" }));
    expect(addressOf(router)).toBe("/quests?faction=Faction_Owl");
    expect(page().getByRole("heading", { level: 1, name: "The story of the Owl Court" })).toHaveFocus();
    await press(list().getByRole("link", { name: "Pacification Quests 2" }));
    expect(addressOf(router)).toBe("/quests?kind=pacification");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("2 of 17 quests");
    expect(names()).toEqual(["The Third Voice", "The Third Voice"]);
  });

  it("begins with the stories, how long they are, and what their first step asks and brings", async () => {
    await openAt("/quests");

    const story = (name: string) => table().getByRole("link", { name }).closest("tr")!;
    expect(wordsOf(story("Owl Court"))).toBe("Owl Court1 chapterObjective: Get hungry, or another objective, the game decidesNo reward");
    expect(wordsOf(story("Reed Folk"))).toBe(
      "Reed Folk3 chapters, 3 choicesObjective: Have at least 3 Flame Wicks for 1 turn (more if you already have that, 5 at most)" +
        "Reward: +100 to 400 Copper, by Era",
    );
    // All of the row leads to the story.
    expect(within(story("Reed Folk")).getAllByRole("link")).toHaveLength(1);
  });

  it("leaves whole facts of a first step to the story, and never the middle of one", async () => {
    const does = [{ text: [{ text: "+2 Warmth" }] }];
    const nap: Outcome = { ...amount, sort: "status", names: ["Long Nap"], where: "your capital", turns: 10, does };
    const stove: Outcome = { ...amount, sort: "unlock", things: [{ kind: "district", key: "Stove", name: "Warm Stove" }], does, moreLines: 1 };
    const [first, ...stories] = quests.stories;
    const tasks = [task("Find a blanket", [], { when: ["with cold feet"] }), task("Sit down", [], { instead: "otherwise" })];
    const begins = [{ tasks: tasks.map((one) => ({ ...one, gives: undefined, last: undefined })), gives: { shown: [nap, stove], notShown: [] } }];
    answered.mockImplementation(() => Response.json({ ...quests, stories: [{ ...first, begins }, ...stories] }));
    await openAt("/quests");

    expect(wordsOf(table().getByRole("link", { name: first.faction.name }).closest("tr"))).toContain(
      "Find a blanket, or another objective, depending on your game" +
        "Reward: +2 Warmth 10 turns, on your capitalWarm Stove, District, can be built",
    );
  });

  it("says for every task what it brings besides the Pacification, and what ends the quests", async () => {
    const answers = [
      {
        tasks: [
          task("Ring the bell", [pacification]),
          task("Carry the bell", [amount, pacification], { failsWhen: ["Fails if the bell falls"] }),
          task("Sell the bell", [amount]),
        ],
      },
    ];
    others = [{ ...village, answers }, { ...village, ref: { ...village.ref, key: "Quest_Marsh_3", name: "A Fourth Voice" }, endsWhen: village.endsWhen.slice(0, 1) }];
    await openAt("/quests");

    expect(wordsOf(row("The Third Voice").querySelector("th"))).toBe("The Third VoiceMarsh Choir");
    expect(tasksOf("The Third Voice")).toEqual([
      "The game picks one:",
      "Objective: Ring the bellOnly the Pacification",
      "Objective: Carry the bellFails if the bell falls.Reward: +40 Experience",
      "Objective: Sell the bellNo Pacification with this objective.Reward: +40 Experience",
    ]);
    expect(page().getByText("With several objectives the game picks one when the quest begins.")).toBeInTheDocument();
    expect(page().getByText("Failure: Somebody sings a wrong note.")).toBeInTheDocument();
    // Only one of the two ends like that.
    expect(page().queryByText(/^Cancellation:/)).not.toBeInTheDocument();
  });

  it("says a task once that all answers share", async () => {
    const tasks = [task("Open it", [], { gives: undefined })];
    const answers = ["Left", "Right"].map((word) => ({ word, tasks, gives: { shown: [amount], notShown: [] } }));
    others = [{ ...curiosity, answers }];
    await openAt("/quests");

    expect(tasksOf("A Lost Slipper")).toEqual(["Objective: Open it", "LeftReward: +40 Experience", "RightReward: +40 Experience"]);
  });

  it("tells the steps of an awakening apart, and says for whom it is", async () => {
    const step = (key: string, next?: string): QuestRow => ({
      ...curiosity,
      group: "awakening",
      customFaction: true,
      ref: { ...curiosity.ref, key, name: "The Long Yawn" },
      answers: [{ tasks: [task("Yawn", [amount], next ? { leadsTo: { quest: { ...curiosity.ref, key: next, name: "The Long Yawn" } } } : {})] }],
    });
    // In another order than the one in which they come.
    others = [step("Yawn_C"), step("Yawn_A", "Yawn_B"), step("Yawn_B", "Yawn_C")];
    await openAt("/quests");

    expect(page().getAllByRole("link", { name: "The Long Yawn" }).map(({ parentElement }) => wordsOf(parentElement))).toEqual(
      ["step 3 of 3", "step 1 of 3", "step 2 of 3"].map((words) => `The Long Yawn${words}Reed Folk and custom factions`),
    );
  });

  it("is short on a phone: the first task, or the words on the buttons", async () => {
    onPhone();
    const { ref } = curiosity;
    others = [
      { ...curiosity, answers: [{ tasks: [task("Look under the bed", [amount]), task("Look in the well", [])] }] },
      { ...curiosity, ref: { ...ref, key: "Side_Reed_3", name: "Two Doors" }, answers: ["Left", "Right"].map((word) => ({ word, tasks: [task("Open it", [])] })) },
    ];
    await openAt("/quests");

    expect(wordsOf(row("A Lost Slipper"))).toBe("A Lost SlipperLook under the bed, or another objective, the game decides");
    expect(wordsOf(row("Two Doors"))).toBe("Two DoorsLeft or Right");
  });

  it("can be asked for again", async () => {
    answered.mockImplementation(() => new Response(null, { status: 503 }));
    await openAt("/quests");
    expect(page().getByRole("alert")).toHaveTextContent("The quests could not be loaded.");

    answered.mockImplementation(() => Response.json(quests));
    await press(page().getByRole("button", { name: "Try again" }));
    await loaded();
    expect(names()).toContain("The Third Voice");
  });
});

describe("the other quests of a faction", () => {
  it("are counted below its story, and lead to those that it can get", async () => {
    const router = await openAt("/quests?faction=Faction_Lantern");
    const others = within(page().getByRole("region", { name: "Other quests for the Lantern Guild" }));
    expect(others.getAllByRole("link").map(wordsOf)).toEqual(["2 Pacification Quests", "Events"]);

    await press(others.getByRole("link", { name: "2 Pacification Quests" }));
    expect(addressOf(router)).toBe("/quests?kind=pacification&faction=Faction_Lantern");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("2 of 17 quests");
    await press(page().getByRole("button", { name: "Show all factions" }));
    expect(addressOf(router)).toBe("/quests?kind=pacification");
    expect(page().getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("are led to without their numbers when those cannot be loaded", async () => {
    answered.mockImplementation(() => new Response(null, { status: 503 }));
    await openAt("/quests?faction=Faction_Reed");
    expect(page().getByRole("heading", { name: "Chapter 3 Three Knocks" })).toBeInTheDocument();
    expect(within(page().getByRole("region", { name: /^Other quests/ })).getByRole("link", { name: "World Quests" })).toBeInTheDocument();
  });
});

describe("the quests of who has said what they play", () => {
  const play = (name: string, key: string) => localStorage.setItem("myGame", JSON.stringify({ faction: { key, name } }));
  const choose = async (name: string) => {
    await press(screen.getByRole("button", { name: /^My faction/ }));
    await press(within(screen.getByRole("region", { name: "My faction" })).getByRole("button", { name }));
  };

  it("begin with their story, which follows another choice", async () => {
    play("Reed Folk", "Faction_Reed");
    const router = await openAt("/mods");
    await press(within(screen.getByRole("navigation", { name: "Main navigation" })).getByRole("link", { name: "Quests" }));
    expect(addressOf(router)).toBe("/quests?faction=Faction_Reed");

    await choose("Lantern Guild");
    expect(addressOf(router)).toBe("/quests?faction=Faction_Lantern");
    expect(page().getByRole("heading", { level: 1, name: "The story of the Lantern Guild" })).toBeInTheDocument();
  });

  it("does not change the quest that is open", async () => {
    const router = await openAt("/quests/Story_Reed_1_Next");
    await choose("Lantern Guild");
    expect(addressOf(router)).toBe("/quests/Story_Reed_1_Next");
  });
});
