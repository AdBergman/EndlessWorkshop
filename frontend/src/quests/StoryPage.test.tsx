import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { info } from "@/game/answers/info";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { forgetAll } from "@/game/load";
import type { Outcome, QuestAmount, QuestStoryAnswer } from "@/game/questTypes";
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
    if (path === "/info") return Response.json(info);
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
/** The line that begins a step, with a link to its quest: "Chapter 1, step 2". */
const lineOf = (step: string) => page().getByRole("link", { name: new RegExp(`^${step}$`, "i") });
/** All that a step says, or only one of its answers. */
function row(step: string, answer?: string) {
  const all = lineOf(step).closest("h3")!.parentElement!;
  return wordsOf(answer ? within(all).getByText(answer).closest("li") : all);
}
/** The step with three objectives. */
const doorStep = "Chapter 3, step 1, after Open the door";
const fold = () => page().getByText("After a failure").closest("details")!;

describe("the map of a story", () => {
  it("has a row for every answer, and all of it leads to the quest", async () => {
    await openAt(map);

    expect(page().getByRole("heading", { level: 1, name: "The story of the Reed Folk" })).toBeInTheDocument();
    expect(page().getByText("Begins on turn 5 at Night speed.")).toBeInTheDocument();
    const wicks = row("Chapter 1, step 1");
    expect(wicks).toContain(
      "Objective: Have at least 3 Flame Wicks for 1 turn (more if you already have that, 5 at most)Reward: +100 to 400 Copper, by Era",
    );
    expect(row("Chapter 1, step 2", "Hit the drum")).toContain(
      "No objective, the choice decides at once, only if nobody sleepsReward: Your stance becomes Loud",
    );
    expect(lineOf("Chapter 1, step 2")).toHaveAttribute("href", "/quests/Story_Reed_1_Next");
  });

  it("has the percent sign with both numbers of a task", async () => {
    const [first] = reedFolk.steps;
    const [task] = first.answers[0].tasks;
    first.answers[0].tasks = [{ ...task, objective: [{ text: "Light 3% of the lamps" }], numbers: [{ number: 3 }, { number: 40 }] }];
    await openAt(map);

    expect(row("Chapter 1, step 1")).toContain("Light 3% of the lamps (more if you already have that, 40% at most)");
  });

  it("says that the Era decides how much it is, and how much as soon as the Era is chosen", async () => {
    await openAt(map);
    expect(row("Chapter 1, step 1")).toContain("+100 to 400 Copper, by Era");

    const choice = page().getByRole("combobox", { name: "Rewards for" });
    await act(async () => userEvent.selectOptions(choice, "Era 2"));
    expect(row("Chapter 1, step 1")).toContain("+200 Copper in Era 2");
    expect(choice).toHaveFocus();
    await act(async () => userEvent.selectOptions(choice, "every Era"));
    expect(row("Chapter 1, step 1")).toContain("+100 to 400 Copper, by Era");
  });

  it("parts where the story parts, one road below the other, and says where they meet or end", async () => {
    await openAt(map);

    const titleOf = (name: string) => wordsOf(road(name).getByRole("heading", { level: 2 }));
    expect(titleOf("After Blow it out")).toBe("Chapter 2 Hush Now if you chose Blow it out in chapter 1, step 2");
    expect(titleOf("After Hit the drum")).toBe("Chapter 2 Bang the Drum if you chose Hit the drum in chapter 1, step 2");
    expect(road("After Hit the drum").queryByText("The story ends here.")).not.toBeInTheDocument();
    expect(page().getByText("Both paths lead on to chapter 3, step 1.")).toBeInTheDocument();
    expect(road("After Open the door").getByText("The story ends here.")).toBeInTheDocument();
    expect(road("After Bolt the door").getByText("The story ends here.")).toBeInTheDocument();
  });

  it("has a heading for a step that only comes after an answer, if its chapter goes on there", async () => {
    const [open] = reedFolk.steps[2].roads;
    // The same chapter as the step where the story parts.
    open.steps[0].quest = { ...open.steps[0].quest, name: reedFolk.steps[2].quest.name };
    open.steps[0].place.step = 2;
    await openAt(map);

    expect(road("After Open the door").getByRole("heading", { name: "Chapter 3, step 2, if you chose Open the door in step 1" })).toBeInTheDocument();
  });

  it("begins the road of an answer with the name of its chapter, if the road goes on into another one", async () => {
    const { quest, roads } = reedFolk.steps[2];
    for (const { steps } of roads) {
      const [first] = steps;
      const last = structuredClone(first);
      Object.assign(last, { quest: { ...last.quest, key: `${last.quest.key}_4`, name: "Good Night" }, place: { ...last.place, chapter: 4 } });
      steps.push(last);
      // The same chapter as the step where the story parts.
      first.quest = { ...first.quest, name: quest.name };
      first.place.step = 2;
    }
    await openAt(map);

    const titlesOf = (name: string) => road(name).getAllByRole("heading", { level: 2 }).map(wordsOf);
    expect(titlesOf("After Open the door")).toEqual(["Chapter 3 Three Knocks if you chose Open the door in step 1", "Chapter 4 Good Night after Open the door"]);
    expect(titlesOf("After Bolt the door")).toEqual(["Chapter 3 Three Knocks if you chose Bolt the door in step 1", "Chapter 4 Good Night after Bolt the door"]);
    expect(chapters().getAllByRole("listitem").map(wordsOf).slice(-4)).toEqual([
      "after Open the door3 Three Knocks",
      "4 Good Night",
      "after Bolt the door3 Three Knocks",
      "4 Good Night",
    ]);
  });

  it("has each task beside its own reward where they bring something else, and the losses first", async () => {
    await openAt(map);

    const tasks = row(doorStep);
    expect(tasks).toMatch(/Objective: Stand at the doorReward: Heron joins you ?or Look through the window \(the game decides which\)Reward: −5 to/);
    expect(tasks).toMatch(/or if the map has no place for it WaitReward: An army appears: 2 × Heron, 2 Units/);
    expect(row("Chapter 2, step 1, after Hit the drum")).toContain("Sulking (negative), 3 turns, on Old Pike−1 Songs");
    // The game does not show this one, and nobody should learn of it only afterwards.
    expect(row("Chapter 2, step 1, after Hit the drum")).toContain("Sulking (negative), permanent, though the game does not tell you−1 Songs");
  });

  it("says before the reward when each comes of two tasks with the same words", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    step.answers[0].tasks = [{ ...first, when: ["if it is dark"] }, { ...first, gives: second.gives, when: ["if it is late"] }];
    await openAt(map);

    expect(row(doorStep)).toMatch(/−5 to −10 Lamp Oil, by Tidefall, if it is late ?Heron joins you if it is dark$/);
    expect(row(doorStep)).not.toContain("another objective");
  });

  it("says that a reward comes only sometimes where nothing tells two tasks apart", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    const both = { shown: [...first.gives!.shown, ...second.gives!.shown], notShown: [] };
    step.answers[0].tasks = [
      { ...first, when: [], instead: undefined },
      { ...first, when: [], instead: undefined, gives: both },
    ];
    await openAt(map);

    expect(row(doorStep)).toMatch(/−5 to −10 Lamp Oil, by Tidefall, sometimes ?Heron joins you$/);
  });

  it("says when it is the first task, where nothing is drawn", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second, wait] = step.answers[0].tasks;
    step.answers[0] = { decided: true, tasks: [{ ...first, when: ["with a door"] }, { ...second, when: ["with no door"] }, wait] };
    await openAt(map);

    expect(row(doorStep)).toMatch(/Stand at the door, only with a door.*or Look through the window, only with no door/);
    expect(row(doorStep)).toMatch(/or if the map has no place for it Wait/);
    expect(row(doorStep)).not.toContain("the game decides");
  });

  it("does not say that the game decides where the first task is for those who can have it", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    step.answers[0] = { gives: first.gives, tasks: [{ ...first, when: ["with a door"] }, { ...second, instead: "otherwise" }] };
    await openAt(map);

    expect(row(doorStep)).toMatch(/Stand at the door, only with a door, otherwise another objectiveReward: Heron joins you$/);
  });

  it("does not take two tasks apart that bring the same", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    const [outcome] = first.gives!.shown;
    second.gives = { shown: [], notShown: [{ ...outcome, onlyIf: { text: "you have none", factions: [], had: false } }] };
    step.answers[0].tasks = [{ ...first, mostOften: true }, second];
    await openAt(map);

    expect(row(doorStep)).toMatch(/Stand at the door, most likely, or another objective, the game decidesReward: Heron joins you$/);
  });

  it("has the way out behind all that the game draws from, also where it brings the same as one of them", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first, second] = step.answers[0].tasks;
    const wait = { ...first, objective: [{ text: "Wait" }], instead: "otherwise" as const };
    step.answers[0].tasks = [{ ...first, when: ["with a door"] }, { ...second, when: ["with a window"] }, wait];
    await openAt(map);

    expect(row(doorStep)).toMatch(/with a doorReward: Heron.*or Look through the window, only with a window.*otherwise WaitReward: Heron/);
  });

  it("says which Territory the game marks, and that the story ends where there is none", async () => {
    const [, hit] = reedFolk.steps[1].answers;
    const [task] = hit.tasks;
    hit.tasks = [{ ...task, territory: "unclaimed, with a river" }, { ...task, last: true, leadsTo: undefined, instead: "noPlace" }];
    await openAt(map);

    expect(row("Chapter 1, step 2", "Hit the drum")).toMatch(/unclaimed, with a river ?If there is no such Territory: the story ends here/);
  });

  it("says of a task that it leads back", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [open, look] = step.answers[0].tasks;
    open.leadsTo = { quest: step.quest, place: step.place };
    look.leadsTo = { quest: { ...step.quest, key: "Story_Reed_Before" }, place: { ...step.place, step: step.place.step - 1, after: [] } };
    await openAt(map);

    expect(row(doorStep)).toMatch(/Heron joins you ?Then this step comes again\..*by Tidefall ?Then back to chapter 3, step 0\./);
  });

  it("says which task comes most often", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const { tasks } = step.answers[0];
    tasks[0].mostOften = true;
    await openAt(map);

    expect(row(doorStep)).toMatch(/Stand at the door, most likelyReward: Heron joins you ?or Look through the window/);
  });

  it("has the condition of a task beside it, also where each task brings something else", async () => {
    const [step] = reedFolk.steps[2].roads[0].steps;
    const [first] = step.answers[0].tasks;
    Object.assign(first, { objective: [{ text: "Stand at the door." }], when: ["with a door"], mostOften: true });
    await openAt(map);

    expect(row(doorStep)).toMatch(/Stand at the door, only with a door, then most likelyReward: Heron joins you ?or Look/);
  });

  it.each([
    [undefined, "Bring 10 to 20 Lamp Oil to the door, amount by Era"],
    [2, "Bring 20 Lamp Oil to the door, amount in Era 2"],
  ])("says how much a task asks for in Era %s", async (era, words) => {
    if (era) localStorage.setItem("myGame", JSON.stringify({ era }));
    const [, hit] = reedFolk.steps[1].answers;
    const objective = [{ text: "Bring some " }, { icon: "Oil", text: " Lamp Oil to the door" }];
    const amount: QuestAmount = { by: { count: "era", from: 1, values: [10, 20] } };
    hit.tasks = [{ ...hit.tasks[0], atOnce: undefined, when: [], objective, price: [{ what: "resource", amount }] }];
    await openAt(map);

    expect(row("Chapter 1, step 2", "Hit the drum")).toContain(words);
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

    const always = page().getByText(/^Either choice:/).closest("li");
    expect(wordsOf(always)).toMatch(/^Either choice: Heron joins you ?Also, though the game does not tell you: ?A Moth joins you$/);
    expect(always).not.toHaveTextContent("Lamp Oil");
    expect(page().getAllByText(/A Moth/)).toHaveLength(1);
    expect(row("Chapter 1, step 2", "Blow it out")).toContain("Lamp Oil");
    expect(row("Chapter 1, step 2", "Hit the drum")).toMatch(/Also: .*Lamp Oil.*sometimes.*Lamp Oil.*Lamp Oil.*as soon as the quest begins/);
  });

  it("says once what the game hides, and with which task it does not come", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    const [open, look] = reedFolk.steps[2].roads[0].steps[0].answers[0].tasks;
    const moth = { ...open.gives!.shown[0], things: [], names: ["A Moth"] };
    const [task] = blow.tasks;
    blow.gives = undefined;
    blow.tasks = [
      { ...task, atOnce: undefined, objective: open.objective, gives: { shown: [], notShown: [moth] } },
      { ...task, atOnce: undefined, objective: look.objective, gives: { shown: [], notShown: [] }, slip: true },
    ];
    hit.gives = { shown: [], notShown: [moth] };
    await openAt(map);

    expect(row("Chapter 1, step 2")).toMatch(
      /Either choice, though the game does not tell you: ?A Moth joins you ?You do not get it with the objective “Look through the window”\. Probably/,
    );
    expect(page().getAllByText(/A Moth/)).toHaveLength(1);
  });

  it("says beside an answer only what the others do not bring", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    const [heron, oil] = reedFolk.steps[2].roads[0].steps[0].answers[0].tasks.map(({ gives }) => gives!.shown[0]);
    blow.gives = { shown: [heron, oil], notShown: [] };
    hit.gives = { shown: [heron], notShown: [] };
    await openAt(map);

    expect(row("Chapter 1, step 2")).toContain("Either choice: Heron joins you");
    expect(row("Chapter 1, step 2", "Blow it out")).toMatch(/Also: −5 to −10 Lamp Oil, by Tidefall$/);
    // The row above says what one gets.
    expect(row("Chapter 1, step 2", "Hit the drum")).toMatch(/only if nobody sleeps$/);
    expect(road("After Bolt the door").getByText("No reward")).toBeInTheDocument();
  });

  it("says where the story ends for some and goes on for others", async () => {
    const [blow, hit] = reedFolk.steps[1].answers;
    blow.tasks = [{ ...blow.tasks[0], last: true, leadsTo: undefined }];
    hit.tasks = [hit.tasks[0], { ...hit.tasks[0], last: true, leadsTo: undefined, when: ["if it is late"] }];
    await openAt(map);

    expect(row("Chapter 1, step 2", "Blow it out")).toContain("The story ends here");
    expect(row("Chapter 1, step 2", "Hit the drum")).toContain("If it is late: the story ends here");
    expect(row(doorStep)).not.toContain("ends here");
  });

  it("says with the answer that the story ends there, and has no road for it", async () => {
    const [, bolt] = reedFolk.steps[2].roads;
    bolt.steps = [];
    const [, answer] = reedFolk.steps[2].answers;
    answer.tasks = [{ ...answer.tasks[0], last: true, leadsTo: undefined }];
    await openAt(map);

    expect(row("Chapter 3, step 1", "Bolt the door")).toContain("The story ends here");
    expect(page().queryByRole("region", { name: "After Bolt the door" })).not.toBeInTheDocument();
    expect(page().queryByText(/leads straight on/)).not.toBeInTheDocument();
  });

  it("says where one chooses that a road can end early, and with what", async () => {
    const [road] = reedFolk.steps[2].roads;
    const [step] = road.steps;
    const [answer] = step.answers;
    const task = { ...answer.tasks[0], last: undefined };
    const early = { ...answer, word: "Whistle", tasks: [task, { ...task, last: true as const, when: ["if it is late"] }] };
    road.steps = [{ ...step, quest: { ...step.quest, key: "Story_Reed_Early" }, answers: [early] }, step];
    await openAt(map);

    const says = `The story can end early in chapter ${step.place.chapter}, step ${step.place.step} with “Whistle”, if it is late.`;
    expect(row("Chapter 3, step 1", "Open the door")).toContain(says);
    expect(row("Chapter 3, step 1", "Bolt the door")).not.toContain("end early");
  });

  it("tells no sentence of the story", async () => {
    await openAt(map);

    expect(page().queryByText(/Give … something/)).not.toBeInTheDocument();
    expect(page().queryByText(/people talk/)).not.toBeInTheDocument();
  });

  it("says with an answer what each ending of its road brings", async () => {
    const [open, bolt] = reedFolk.steps[2].roads;
    const [end] = bolt.steps;
    const heron = open.steps[0].answers[0].tasks[0].gives!.shown[0];
    const moth = { ...heron, things: [], names: ["A Moth"] };
    const brings = (shown: Outcome[]) => ({ ...end.answers[0], gives: { shown, notShown: [] } });
    bolt.steps.push({ ...end, quest: { ...end.quest, key: "Story_Reed_4" }, answers: [brings([heron, moth]), brings([moth]), brings([])] });
    await openAt(map);

    const endings = page().getByText("At the end of this path:").parentElement;
    expect(endings?.closest("li")).toHaveTextContent("Bolt the door");
    expect(within(endings!).getAllByRole("listitem").map(wordsOf)).toEqual(["Heron joins you A Moth joins you", "orA Moth joins you", "orNo reward"]);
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

    const endings = page().getByText("At the end of this path:").parentElement;
    expect(endings?.closest("li")).toHaveTextContent("Bolt the door");
    expect(within(endings!).getAllByRole("listitem").map(wordsOf)).toEqual([
      expect.stringMatching(/^Better Rod(?!.*Fishing)/),
      "orHeron joins you",
      expect.stringMatching(/^orThe game does not tell you: ?Fishing Rod/),
    ]);
  });

  it("has words instead of links in its rows on a phone, where a finger opens the quest", async () => {
    onPhone();
    await openAt(map);

    const links = within(lineOf("Chapter 1, step 1").closest("li")!).getAllByRole("link");
    expect(links).toHaveLength(1);
  });

  it("names the task that leads to a step which others pass by", async () => {
    const [step, , next] = reedFolk.steps;
    const [task] = step.answers[0].tasks;
    const leadsTo = { quest: next.quest, place: next.place };
    step.answers[0].tasks = [
      { ...task, objective: [{ text: "Leave the light on" }], leadsTo },
      { ...task, objective: [{ text: "Turn it off" }], leadsTo: undefined },
    ];
    reedFolk.steps = [step, { ...next, canBeSkipped: true }];
    await openAt(map);

    expect(page().getByText("Comes only after “Leave the light on” in chapter 1, step 1.")).toBeInTheDocument();
  });

  it("says what a step waits for, and that it may not come", async () => {
    const afterChapter = { turns: 10, chapter: 1, quest: reedFolk.steps[0].quest };
    Object.assign(reedFolk.steps[2], { comes: { fromTurn: 10, afterChapter, when: "after the first Tidefall" }, canBeSkipped: true });
    await openAt(map);

    expect(
      page().getByText("Comes from turn 10, and 10 turns after chapter 1 began at the earliest, after the first Tidefall."),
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
    const button = page().getByRole("button", { name: "Contents" });
    await press(button);
    await press(chapters().getByRole("link", { name: "2 Bang the Drum" }));

    expect(router.state.location.hash).toBe("#chapter-2-2");
    expect(page().getByRole("heading", { name: "Chapter 2 Bang the Drum if you chose Hit the drum in chapter 1, step 2" })).toHaveFocus();
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(page().getByRole("link", { name: "Read it from the beginning" })).toBeInTheDocument();
  });

  it("names the chapter that one reads in a line on a phone, with all others behind it", async () => {
    onPhone();
    const router = await openAt(map);
    const button = page().getByRole("button", { name: /^Chapter \d, / });
    await press(button);
    const parts = within(page().getByRole("navigation", { name: "On this page" }));
    expect(parts.getAllByRole("link").map(wordsOf)).toContain("Chapter 2, Bang the Drum, after Hit the drum");
    await press(parts.getByRole("link", { name: "Chapter 3, Three Knocks" }));

    expect(router.state.location.hash).toBe("#chapter-3");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(page().getByRole("heading", { name: "Chapter 3 Three Knocks" })).toHaveFocus();
  });

  it("goes from a quest to its row", async () => {
    await openAt("/quests/Story_Reed_1_Next");
    await press(within(page().getByRole("article")).getByRole("link", { name: "Reed Folk" }));

    expect(lineOf("Chapter 1, step 2")).toHaveFocus();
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
    expect(within(fold()).getByText("Fails if you turn the light on.")).toBeInTheDocument();

    await press(lineOf("Chapter 1, step 2"));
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
  const list = () => screen.queryByRole("complementary", { name: "Contents" });

  it("is gone when it is closed, also on the next page", async () => {
    await openAt(map);
    await press(page().getByRole("button", { name: "Contents" }));
    expect(list()).not.toBeInTheDocument();

    await press(lineOf("Chapter 1, step 2"));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    expect(list()).not.toBeInTheDocument();
    await press(page().getByRole("button", { name: "Contents" }));
    expect(list()).toBeInTheDocument();
  });

  it("is the same one from quest to quest, so that it stays where it was scrolled to", async () => {
    await openAt(map);
    const before = list();
    await press(lineOf("Chapter 1, step 2"));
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
