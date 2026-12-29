import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { forgetAll } from "@/game/load";
import type { Outcome, QuestStoryAnswer } from "@/game/questTypes";
import type { Ref } from "@/game/types";


/** What the server says about the story of a faction. */
const stories = vi.fn<(key: string) => Response>();
let reedFolk: QuestStoryAnswer;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  reedFolk = structuredClone(questStory);
  stories.mockReset().mockImplementation((key) => {
    const known = quests.stories.find(({ faction }) => faction.key === key);
    return known ? Response.json({ ...reedFolk, faction: known.faction }) : new Response(null, { status: 404 });
  });
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return Response.json(quests);
    if (path.startsWith("/quests/stories/")) return stories(path.replace("/quests/stories/", ""));
    if (path === "/quests/Story_Reed_1_Next") return Response.json(quest);
    return new Response(null, { status: 404 });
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
  await act(async () => undefined);
  return router;
}

const map = "/quests?faction=Faction_Reed";
const onPhone = () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  // The tests have no window for it.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
};
const press = (target: Element) => act(async () => userEvent.click(target));
const wordsOf = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();
const page = () => within(screen.getByRole("main"));
const road = (name: string) => within(page().getByRole("region", { name }));
const chapters = () => within(screen.getByRole("group", { name: "The story of the Reed Folk" }));
/** All that a row says, by the name of its link. */
const row = (name: string | RegExp) => wordsOf(page().getByRole("link", { name }).closest("li"));
const fold = () => page().getByText("After a failure").closest("details")!;

describe("the map of a story", () => {
  it("has a row for every answer, and all of it leads to the quest", async () => {
    await openAt(map);

    expect(page().getByRole("heading", { level: 1, name: "The story of the Reed Folk" })).toBeInTheDocument();
    expect(page().getByText("Begins on turn 5 at Night speed.")).toBeInTheDocument();
    expect(row("Chapter 1, step 1, Have at least 3 Flame Wicks for 1 turn")).toContain("or up to 5 +100 to 400 Copper");
    expect(row("Chapter 1, step 2, Hit the drum")).toContain("No task: your answer decides at once. Your stance becomes Loud");
    expect(page().getByRole("link", { name: "Chapter 1, step 2, Hit the drum" })).toHaveAttribute("href", "/quests/Story_Reed_1_Next");
  });

  it("says how much it is in the Era of My game", async () => {
    localStorage.setItem("myGame", JSON.stringify({ era: 2 }));
    await openAt(map);

    expect(row(/^Chapter 1, step 1,/)).toContain("+200 Copper in Era 2");
  });

  it("parts where the story parts, and says where the roads meet or end", async () => {
    await openAt(map);

    expect(road("After Blow it out").getByRole("heading", { name: "Chapter 2 Hush Now" })).toBeInTheDocument();
    expect(road("After Hit the drum").getByRole("heading", { name: "Chapter 2 Bang the Drum" })).toBeInTheDocument();
    expect(road("After Hit the drum").queryByText("The story ends here.")).not.toBeInTheDocument();
    expect(page().getByText("Both roads lead on to chapter 3, step 1.")).toBeInTheDocument();
    expect(road("After Open the door").getByText("The story ends here.")).toBeInTheDocument();
    expect(road("After Bolt the door").getByText("The story ends here.")).toBeInTheDocument();
  });

  it("says which task brings which reward, and which are the losses", async () => {
    await openAt(map);

    expect(row(/Stand at the door$/)).toContain("or another task, the game decidesDepends on the task:Stand at the doorHeron joins you");
    expect(row(/Stand at the door$/)).toContain("WaitAn army appears: 2 × Heron, 2 Units that the game picks");
    expect(row(/Use action "Hush" and pay$/)).toContain("pay −1 Songs Sulking, a loss, 3 turns, on Old Pike");
    expect(row(/Use action "Hush" and pay$/)).toContain("The game does not show this:−1 Songs Sulking, a loss, for good");
  });

  it("says when each comes of two tasks with the same words", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    step.answers[0].tasks = [{ ...first, onlyIf: ["it is dark"] }, { ...first, gives: second.gives, onlyIf: ["it is late"] }];
    await openAt(map);

    expect(row(/Stand at the door$/)).toMatch(/Depends on the task:If it is darkHeron joins you.*If it is late −5 to −10 Lamp Oil/);
  });

  it("names no task where nothing tells them apart, and says that the game decides", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    step.answers[0].tasks = [{ ...first, onlyIf: [], instead: undefined }, { ...first, onlyIf: [], instead: undefined, gives: second.gives }];
    await openAt(map);

    expect(row(/Stand at the door/)).toMatch(/The game decides which:Heron joins you.*−5 to −10 Lamp Oil/);
  });

  it("does not take two tasks apart that bring the same", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    const [outcome] = first.gives!.shown;
    second.gives = { shown: [], notShown: [{ ...outcome, onlyIf: { text: "you have none", factions: [], had: false } }] };
    step.answers[0].tasks = [first, second];
    await openAt(map);

    expect(row(/Stand at the door$/)).not.toContain("Depends on the task");
    expect(row(/Stand at the door$/)).toContain("Heron joins you");
  });

  it("says once what every answer and every task brings, and in the rows only what differs", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    const [heron, oil] = reedFolk.steps[2].roads[0].steps[0].answers[0].tasks.map(({ gives }) => gives!.shown[0]);
    const moth = { ...heron, things: [], names: ["A Moth"] };
    blow.gives = { shown: [heron, oil], notShown: [moth] };
    hit.gives = undefined;
    hit.tasks = [
      { ...hit.tasks[0], gives: { shown: [oil, heron, oil], notShown: [moth] } },
      { ...hit.tasks[0], gives: { shown: [heron, { ...oil, atStart: true }], notShown: [moth] } },
    ];
    await openAt(map);

    const always = page().getByText("Whatever you do:").parentElement;
    expect(wordsOf(always)).toMatch(/^Whatever you do:Heron joins you.*The game does not show this:A Moth joins you/);
    expect(always).not.toHaveTextContent("Lamp Oil");
    expect(page().getAllByText(/A Moth/)).toHaveLength(1);
    expect(row("Chapter 1, step 2, Blow it out")).toContain("Lamp Oil");
    expect(row("Chapter 1, step 2, Hit the drum")).toMatch(/Depends on the task:.*Lamp Oil.*Lamp Oil.*Lamp Oil.*as soon as the quest begins/);
  });

  it("says where an answer brings nothing besides, and nothing at all where none does", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    const [heron, oil] = reedFolk.steps[2].roads[0].steps[0].answers[0].tasks.map(({ gives }) => gives!.shown[0]);
    blow.gives = { shown: [heron, oil], notShown: [] };
    hit.gives = { shown: [heron], notShown: [] };
    const [open, bolt] = reedFolk.steps[2].answers;
    open.gives = bolt.gives = { shown: [heron], notShown: [] };
    await openAt(map);

    expect(row("Chapter 1, step 2, Blow it out")).not.toContain("Nothing more");
    expect(row("Chapter 1, step 2, Hit the drum")).toMatch(/Nothing more$/);
    expect(row("Chapter 3, step 1, Open the door")).not.toMatch(/Nothing more|No reward/);
    expect(road("After Bolt the door").getByText("No reward")).toBeInTheDocument();
  });

  it("says where the story ends for some and goes on for others", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    blow.tasks = [{ ...blow.tasks[0], last: true, leadsTo: undefined }];
    hit.tasks = [hit.tasks[0], { ...hit.tasks[0], last: true, leadsTo: undefined }];
    await openAt(map);

    expect(row("Chapter 1, step 2, Blow it out")).toContain("With this answer the story ends here.");
    expect(row("Chapter 1, step 2, Hit the drum")).toContain("or another task, the game decides (with one of them the story ends here)");
    expect(row(/Stand at the door$/)).not.toContain("ends here");
  });

  it("ends a road without steps where the roads never meet", async () => {
    const [, bolt] = reedFolk.steps[2].roads;
    bolt.steps = [];
    const [, answer] = reedFolk.steps[2].answers;
    answer.tasks = [{ ...answer.tasks[0], last: true, leadsTo: undefined }];
    await openAt(map);

    expect(road("After Bolt the door").getByText("The story ends here.")).toBeInTheDocument();
    expect(page().queryByText("With this answer the story ends here.")).not.toBeInTheDocument();
    expect(page().queryByText("Leads straight on.")).not.toBeInTheDocument();
  });

  it("tells no sentence of the story", async () => {
    await openAt(map);

    expect(page().queryByText(/Give … something/)).not.toBeInTheDocument();
    expect(page().queryByText(/people talk/)).not.toBeInTheDocument();
  });

  it("says at the head of a road what each of its endings brings", async () => {
    const [open, bolt] = reedFolk.steps[2].roads;
    const [end] = bolt.steps;
    const heron = open.steps[0].answers[0].tasks[0].gives!.shown[0];
    const moth = { ...heron, things: [], names: ["A Moth"] };
    const brings = (shown: Outcome[]) => ({ ...end.answers[0], gives: { shown, notShown: [] } });
    bolt.steps.push({ ...end, quest: { ...end.quest, key: "Story_Reed_4" }, answers: [brings([heron, moth]), brings([moth]), brings([])] });
    await openAt(map);

    const endings = road("After Bolt the door").getByText("At the end of this road:").parentElement;
    expect(within(endings!).getAllByRole("listitem").map(wordsOf)).toEqual(["Heron joins you A Moth joins you", "orA Moth joins you", "orNo reward"]);
    // It ends with its first step, which stands right below.
    expect(road("After Open the door").queryByText("At the end of this road:")).not.toBeInTheDocument();
  });

  it("counts at the end of a road what the game does not show, but not what the task takes back", async () => {
    const bolt = reedFolk.steps[2].roads[1];
    const [end] = bolt.steps;
    const [answer] = end.answers;
    const rod: Ref = { kind: "equipment", key: "Equipment_Rod", name: "Fishing Rod" };
    const heron = reedFolk.steps[2].roads[0].steps[0].answers[0].tasks[0].gives!.shown[0];
    const equipment = (thing: Ref, atStart?: true): Outcome => ({ ...heron, sort: "equipment", things: [thing], names: [], atStart });
    const better = equipment({ ...rod, key: "Equipment_Rod_2", name: "Better Rod" });
    const brings = (shown: Outcome[], notShown: Outcome[] = []) => ({ ...answer, gives: { shown, notShown } });
    bolt.steps.push({
      ...end,
      quest: { ...end.quest, key: "Story_Reed_4" },
      answers: [
        { ...brings([better, equipment(rod, true)]), tasks: [{ ...answer.tasks[0], price: [{ what: "equipment", of: rod }] }] },
        brings([heron]),
        // The same as the one before it, whether the game shows it or not.
        brings([], [heron]),
        brings([], [equipment(rod)]),
      ],
    });
    await openAt(map);

    const endings = road("After Bolt the door").getByText("At the end of this road:").parentElement;
    expect(within(endings!).getAllByRole("listitem").map(wordsOf)).toEqual([
      expect.stringMatching(/^Better Rod(?!.*Fishing)/),
      "orHeron joins you",
      expect.stringMatching(/^orThe game does not show this:Fishing Rod/),
    ]);
  });

  it("has words instead of links in its rows on a phone, where a finger opens the quest", async () => {
    onPhone();
    await openAt(map);

    const links = within(page().getByRole("link", { name: /^Chapter 1, step 1,/ }).closest("li")!).getAllByRole("link");
    expect(links).toHaveLength(1);
  });

  it("says what a step waits for, and that it may not come", async () => {
    const afterChapter = { turns: 10, chapter: 1, quest: reedFolk.steps[0].quest };
    Object.assign(reedFolk.steps[2], { comes: { fromTurn: 10, afterChapter, onlyIf: ["at least 1 Tidefall has come"] }, canBeSkipped: true });
    await openAt(map);

    expect(
      page().getByText("Comes from turn 10, and 10 turns after chapter 1 began at the earliest, if at least 1 Tidefall has come."),
    ).toBeInTheDocument();
    expect(page().getByText("(this step comes only sometimes)")).toBeInTheDocument();
  });
});

describe("the way around the map", () => {
  it("goes to a chapter of any road by its name", async () => {
    const router = await openAt(map);

    expect(chapters().getAllByRole("listitem").map(wordsOf)).toEqual([
      "1 Lights Out",
      "after Blow it out2 Hush Now",
      "after Hit the drum2 Bang the Drum",
      "3 Three Knocks",
      "after Open the door3 Somebody Is There",
      "after Bolt the door3 Nobody Is There",
    ]);
    await press(chapters().getByRole("link", { name: "3 Three Knocks" }));

    expect(router.state.location.hash).toBe("#chapter-3");
    expect(router.state.location.search).toBe("?faction=Faction_Reed");
    expect(page().getByRole("heading", { name: "Chapter 3 Three Knocks" })).toHaveFocus();
  });

  it("has its list over the page on a phone, where a press on a chapter closes it", async () => {
    onPhone();
    const router = await openAt(map);
    expect(screen.queryByRole("group", { name: "The story of the Reed Folk" })).not.toBeInTheDocument();
    const button = page().getByRole("button", { name: "Quest list" });
    await press(button);
    await press(chapters().getByRole("link", { name: "2 Bang the Drum" }));

    expect(router.state.location.hash).toBe("#chapter-2-2");
    expect(page().getByRole("heading", { name: "Chapter 2 Bang the Drum" })).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(page().getByRole("link", { name: "Read it from the beginning" })).toBeInTheDocument();
  });

  it("goes from a quest to its row", async () => {
    await openAt("/quests/Story_Reed_1_Next");
    await press(within(page().getByRole("article")).getByRole("link", { name: "Reed Folk" }));

    expect(page().getByRole("link", { name: "Chapter 1, step 2, Blow it out" })).toHaveFocus();
  });

  it("shows another story, from its top", async () => {
    const router = await openAt(`${map}#chapter-3`);
    await press(within(screen.getByRole("navigation", { name: "Stories" })).getByRole("link", { name: "Owl Court" }));

    expect(router.state.location.search + router.state.location.hash).toBe("?faction=Faction_Owl");
    expect(page().getByRole("heading", { level: 1, name: "The story of the Owl Court" })).toHaveFocus();
  });

  it("has the roads after a failure apart, and leaves them open for who comes back", async () => {
    const router = await openAt(map);
    expect(fold()).not.toHaveAttribute("open");
    expect(wordsOf(fold().querySelector("summary"))).toBe("After a failure 1 quest, only when a step of the story fails");
    await act(async () => {
      fold().open = true;
      fold().dispatchEvent(new Event("toggle"));
    });
    expect(within(fold()).getByText(/^What makes it fail:/)).toHaveTextContent("What makes it fail: You turn the light on");

    await press(page().getByRole("link", { name: "Chapter 1, step 2, Blow it out" }));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    await act(async () => router.navigate(-1));
    expect(fold()).toHaveAttribute("open");
  });

  it("counts all quests after a failure, also those on a road", async () => {
    const { steps } = reedFolk.afterFailure[0];
    steps[0].roads = [{ after: ["Knock"], steps: [{ ...steps[0], quest: { ...steps[0].quest, key: "Side_Reed_Late" }, roads: [] }] }];
    await openAt(map);
    expect(wordsOf(fold().querySelector("summary"))).toBe("After a failure 2 quests, only when a step of the story fails");
  });

  it("says where a road after a failure leads back into the story", async () => {
    const [task] = reedFolk.afterFailure[0].steps[0].answers[0].tasks;
    delete task.last;
    task.leadsTo = { quest: reedFolk.steps[2].quest, place: reedFolk.steps[2].place };
    await openAt(map);

    expect(within(fold()).getByText(/^Leads on to/)).toHaveTextContent("Leads on to chapter 3, step 1.");
  });
});

describe("the list beside the page", () => {
  const list = () => screen.queryByRole("complementary", { name: "Quest list" });

  it("is gone when it is closed, also on the next page", async () => {
    await openAt(map);
    await press(page().getByRole("button", { name: "Quest list" }));
    expect(list()).not.toBeInTheDocument();

    await press(page().getByRole("link", { name: "Chapter 1, step 2, Blow it out" }));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    expect(list()).not.toBeInTheDocument();
    await press(page().getByRole("button", { name: "Quest list" }));
    expect(list()).toBeInTheDocument();
  });

  it("is the same one from quest to quest, so that it stays where it was scrolled to", async () => {
    await openAt(map);
    const before = list();
    await press(page().getByRole("link", { name: "Chapter 1, step 2, Blow it out" }));
    expect(list()).toBe(before);
  });
});

describe("a story that cannot be shown", () => {
  it("can be asked for again, and keeps its title", async () => {
    await openAt("/quests/Story_Reed_1_Next");
    stories.mockReturnValue(new Response(null, { status: 500 }));
    forgetAll();
    await press(within(page().getByRole("article")).getByRole("link", { name: "Reed Folk" }));

    expect(page().getByRole("alert")).toHaveTextContent("The story could not be loaded.");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("The story of the Reed Folk");

    stories.mockImplementation(() => Response.json(reedFolk));
    await press(page().getByRole("button", { name: "Try again" }));
    expect(page().getByRole("heading", { name: "Chapter 3 Three Knocks" })).toBeInTheDocument();
  });

  it("says so when there is none with this address", async () => {
    await openAt("/quests?faction=Faction_Nobody");

    expect(page().getByRole("alert")).toHaveTextContent("No story has this address. All quests");
  });
});
