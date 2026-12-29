import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { info } from "@/game/answers/info";
import { majorFaction } from "@/game/answers/majorFaction";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { questWithATask } from "@/game/answers/questWithATask";
import { forgetAll } from "@/game/load";
import type { Outcome, QuestAnswer, QuestAnswerOption, QuestStep, QuestStoryAnswer, QuestTask } from "@/game/questTypes";


/** What the server says about one quest. */
const answers = vi.fn<(key: string) => Response>();

const stepsOf = (steps: QuestStep[]): QuestStep[] => steps.flatMap((step) => [step, ...step.roads.flatMap((road) => stepsOf(road.steps))]);

/** A quest of the story, as far as the story knows it. */
function fromStory(key: string): QuestAnswer | undefined {
  const step = stepsOf([...questStory.steps, ...questStory.afterFailure.flatMap(({ steps }) => steps)]).find((step) => step.quest.key === key);
  const row = quests.others.find(({ ref }) => ref.key === key);
  const heading = { title: `${key} | Endless Legend 2`, description: "" };
  const rest = { heading, reachable: true, question: [], opening: [], talks: [] };
  if (step) return { ...rest, ref: step.quest, group: "story", place: step.place, factions: [questStory.faction], endsWhen: [], answers: step.answers };
  return row && { ...rest, ...row };
}

let story: QuestStoryAnswer;

beforeEach(() => {
  story = structuredClone(questStory);
  forgetAll();
  localStorage.clear();
  const known = [quest, questWithATask];
  answers.mockReset().mockImplementation((key) => {
    const found = known.find(({ ref }) => ref.key === key) ?? fromStory(key);
    return found ? Response.json(found) : new Response(null, { status: 404 });
  });
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return Response.json(quests);
    if (path === "/info") return Response.json(info);
    if (path === "/quests/stories/Faction_Reed") return Response.json(story);
    if (path === "/factions/Faction_Reed") return Response.json(majorFaction);
    if (path.startsWith("/quests/")) return answers(path.replace("/quests/", ""));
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
/** One of the rows by the word on its button. */
const answer = (word: string) => page().getByRole("region", { name: word });
const steps = () => within(screen.getByRole("group", { name: "The story of the Reed Folk" }));

/** Opens a quest whose only answer is this one. */
async function openWith(option: Partial<QuestAnswerOption>, change: Partial<QuestAnswer> = {}) {
  answers.mockImplementation(() => Response.json({ ...questWithATask, answers: [{ ...questWithATask.answers[0], ...option }], ...change }));
  await openAt("/quests/Story_Reed_2_Loud");
}

describe("a quest with a choice", () => {
  it("says what stands on the screen of the game, and where each answer leads", async () => {
    await openAt("/quests/Story_Reed_1_Next");

    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    expect(page().getByText("Chapter 1, step 2")).toBeInTheDocument();
    expect(page().getByText(/people talk/)).toHaveTextContent("people talk.");
    expect(page().getAllByText("The Neighbour")).toHaveLength(2);
    expect(within(answer("Blow it out")).getByRole("link", { name: "chapter 2, step 1, after Blow it out" })).toHaveAttribute(
      "href",
      "/quests/Story_Reed_2_Quiet",
    );
    expect(wordsOf(answer("Hit the drum"))).toContain("Your stance becomes Loud");
    expect(page().getByText(/^Both paths meet again in/)).toHaveTextContent("Both paths meet again in chapter 3, step 1.");
  });

  it("has its key at the end, for who makes mods", async () => {
    await openAt("/quests/Story_Reed_1_Next");
    expect(page().getByText("Story_Reed_1_Next")).toBeInTheDocument();
  });

  it("has no task to do, says when it can be given, and names the next task", async () => {
    await openAt("/quests/Story_Reed_1_Next");

    expect(wordsOf(answer("Hit the drum"))).toContain("No objective, the choice decides at onceOnly if nobody sleeps.");
    expect(wordsOf(answer("Hit the drum"))).toContain('Next: Use action "Hush" and pay');
    expect(wordsOf(answer("Blow it out"))).not.toContain("Next:");
  });

  it("says where the stance can be chosen again", async () => {
    const [stance] = quest.answers[0].gives!.shown;
    story.steps[2].answers.forEach(({ gives }) => gives!.shown.push(stance));
    await openAt("/quests/Story_Reed_1_Next");

    expect(page().getByText(/^You choose your stance again/)).toHaveTextContent("You choose your stance again in chapter 3, step 1.");
  });

  it("tells a step apart by its name where the numbers are the same", async () => {
    await openAt("/quests/Story_Reed_3");

    expect(within(answer("Open the door")).getByRole("link", { name: "Somebody Is There" })).toBeInTheDocument();
  });

  it("goes to the next step, and Back leads here again", async () => {
    const router = await openAt("/quests/Story_Reed_1_Next");

    await press(within(answer("Hit the drum")).getByRole("link", { name: /^chapter 2/ }));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Bang the Drum");
    expect(document.title).toBe(questWithATask.heading.title);

    await act(async () => router.navigate(-1));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
  });
});

describe("the roads after a choice", () => {
  const changes = () => within(page().getByRole("region", { name: "Effects by choice" }));
  const roads = () => changes().getAllByRole("region", { hidden: true }).map((road) => road.getAttribute("aria-label"));
  const fold = () => page().getByText("Every step of these paths").closest("details")!;

  it("stand open up to where they meet again", async () => {
    await openAt("/quests/Story_Reed_1_Next");

    expect(page().queryByText("Every step of these paths")).not.toBeInTheDocument();
    expect(roads()).toEqual(["After Blow it out", "After Hit the drum"]);
    expect(changes().getByRole("link", { name: "Chapter 2, Step 1, after Hit the drum" })).toHaveAttribute("href", "/quests/Story_Reed_2_Loud");
  });

  it("have their chapters where they never meet, and every step when somebody wants to see them", async () => {
    const [, , { quest: ref, place }] = story.steps;
    answers.mockImplementation(() => Response.json({ ...quest, ref, place, meets: undefined }));
    await openAt("/quests/Story_Reed_3");
    expect(changes().getByText("These paths never meet again.")).toBeInTheDocument();
    expect(changes().getAllByRole("listitem").map(wordsOf).slice(0, 2)).toEqual(["Somebody Is There chapter 3", "Nobody Is There chapter 3"]);
    expect(fold()).not.toHaveAttribute("open");
    expect(roads()).toEqual(["After Open the door", "After Bolt the door"]);

    await act(async () => {
      fold().open = true;
      fold().dispatchEvent(new Event("toggle"));
    });
    cleanup();
    await openAt("/quests/Story_Reed_3");
    expect(fold()).toHaveAttribute("open");
  });

  it("are not there where nothing parts", async () => {
    await openAt("/quests/Story_Reed_2_Loud");
    expect(page().queryByText("Effects by choice")).not.toBeInTheDocument();
  });
});

describe("a task", () => {
  it("says what it asks for, and what that costs", async () => {
    await openAt("/quests/Story_Reed_2_Loud");
    const words = wordsOf(page().getByRole("article"));

    expect(page().getByRole("link", { name: "Hush" })).toBeInTheDocument();
    expect(words).toContain("Give … something for the noise.");
    expect(words).toContain("Cost:50 Copper100 to 400 Lamp OilEra 1 to 3: 100 / 200 / 400 Unit");
    expect(words).toContain("Fails if you turn the light on.");
    expect(page().getByText(/^On failure:/)).toHaveTextContent("On failure: chapter 2, step 1, after a failure");
  });

  it("says the price of an action", async () => {
    await openAt("/quests/Story_Reed_2_Loud");

    expect(page().getByText(/^Each time/)).toHaveTextContent("Each time 12 Ideas, +2 for each Moths");
  });

  it("stands without the price and the story when those cannot be loaded", async () => {
    vi.stubGlobal("fetch", async (address: string) =>
      address.endsWith("/quests/Story_Reed_2_Loud") ? Response.json(questWithATask) : new Response(null, { status: 500 }),
    );
    await openAt("/quests/Story_Reed_2_Loud");
    expect(page().getByText(/Give … something/)).toBeInTheDocument();
    expect(page().queryByText(/^Each time/)).not.toBeInTheDocument();
  });

  it("has a higher number for those who have more", async () => {
    await openAt("/quests/Story_Reed_1");

    expect(page().getByText(/when the quest begins\.$/)).toHaveTextContent("3 / 5, the first that you do not have yet when the quest begins.");
  });

  it("says which Territories the game can mark for it", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, territory: "unclaimed, with a river" }] });

    expect(page().getByText("Territory: unclaimed, with a river.")).toBeInTheDocument();
  });

  it("says once what all answers have in common", async () => {
    const [one] = questWithATask.answers;
    const next = one.tasks.map((task) => ({ ...task, objective: [{ text: "Collect 3 owls" }] }));
    const [help, refuse] = ["Help", "Refuse"].map((word) => ({ ...one, word, tasks: next }));
    await openWith({}, { answers: [help, { ...refuse, gives: { shown: [], notShown: [] } }] });

    expect(page().getAllByText("Collect 3 owls")).toHaveLength(1);
    expect(wordsOf(answer("Refuse"))).toBe("RefuseRewardNo reward");
    expect(page().getByText(/^Both choices lead to/)).toHaveTextContent("Both choices lead to chapter 3, step 1.");
  });

  it("says once what every answer brings", async () => {
    const [one] = questWithATask.answers;
    const other = one.tasks.map((task) => ({ ...task, objective: [{ text: "Collect 3 owls" }] }));
    await openWith({}, { answers: [{ ...one, word: "Help" }, { ...one, word: "Refuse", tasks: other }] });

    expect(wordsOf(page().getByRole("article"))).toContain("Either choice: Sulking (negative), 3 turns, on Old Pike");
    expect(wordsOf(answer("Refuse"))).toContain("Collect 3 owls");
    expect(wordsOf(answer("Refuse"))).not.toMatch(/Reward|Sulking/);
  });

  it("says that a slip of the game keeps its trait back", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, slip: true }] });

    expect(page().getByText("The trait goes only to players who have it already.")).toBeInTheDocument();
  });

  it("says of the usual one that it comes most often", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, mostOften: true }, task] });

    expect(page().getAllByText(/most likely$/)).toHaveLength(1);
  });

  it("is one of several that the game picks, and the way out stands last", async () => {
    await openAt("/quests/Story_Reed_3_Open");
    const words = wordsOf(page().getByRole("article"));

    expect(words).toContain("The game picks one of these 2 when the quest begins:Objective: Stand at the door");
    expect(words).toContain("If the map has no place for it:Objective: Wait");
    expect(words).toContain("An army appears: 2 × Heron, 2 Units that the game picks, whose side it takes: Not known");
    expect(page().getAllByText("The story ends here")).toHaveLength(1);
  });

  it("picks one of the usual ones, and only else the one that has a condition of its own too", async () => {
    const [task] = questWithATask.answers[0].tasks;
    const door = { ...task, objective: [{ text: "Knock" }], when: ["with a door"] };
    const wait: QuestTask = { ...task, objective: [{ text: "Wait" }], when: ["if your best House has a chair"], instead: "otherwise" };
    await openWith({ tasks: [{ ...task, when: ["if it is dark"] }, door, wait] });
    const words = wordsOf(page().getByRole("article"));

    expect(words).toContain("The game picks one of these 2 when the quest begins:");
    expect(words).toMatch(/Otherwise: Wait ?Only if your best House has a chair\./);
  });

  it("says openly which one comes, where another one is for everybody else", async () => {
    await openAt("/quests/Story_Reed_3_Shut");
    const words = wordsOf(page().getByRole("article"));

    expect(words).toContain("Tell the Marsh ChoirOnly if the Marsh Choir is awake.");
    expect(words).toContain("Otherwise: Go to bed");
    expect(words).toContain("No reward");
  });

  it("says of each when it comes, where the game never draws one", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ decided: true, tasks: [{ ...task, when: ["if it is dark"] }, { ...task, when: ["if it is not dark"] }] });
    const words = wordsOf(page().getByRole("article"));

    expect(words).toContain("Only if it is dark.");
    expect(words).toContain("Only if it is not dark.");
    expect(words).not.toMatch(/the game (picks|gives)/i);
  });

  it("does not say otherwise where no condition stands above it", async () => {
    const [task] = questWithATask.answers[0].tasks;
    const bed: QuestTask = { ...task, objective: [{ text: "Go to bed" }], when: [], instead: "otherwise" };
    await openWith({ tasks: [{ ...task, when: [] }, bed] });

    expect(wordsOf(page().getByRole("article"))).toContain("If the game cannot give that one: Go to bed");
  });

  it("says that nobody knows what makes it fail", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, failsWhen: [] }] });

    expect(page().getByText(/^Failure condition:/)).toHaveTextContent("Failure condition: Not known");
  });

  it("has the condition below its task, and what the others need on the map behind a press", async () => {
    const [task] = questWithATask.answers[0].tasks;
    const home: QuestTask = { ...task, objective: [{ text: "Go home" }], when: [], needs: [] };
    const door: QuestTask = { ...home, objective: [{ text: "Knock" }], needs: ["if the tile has a door"] };
    await openWith({ tasks: [{ ...task, when: ["if it is dark", "if it is late"] }, home, door] });

    expect(page().getByText("Only if it is dark or if it is late.")).toBeInTheDocument();
    const which = page().getByText("Conditions of the other objectives").closest("details");
    expect(which).not.toHaveAttribute("open");
    expect(wordsOf(which)).not.toContain("it is dark");
    expect(wordsOf(which)).toContain("Go home: always possible");
    expect(wordsOf(which)).toContain("Knock: only if the tile has a door");
  });

  it("keeps them open for who goes on and comes back", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, when: ["if it is dark"] }, task] });
    const which = () => page().getByText("Condition of the other objective").closest("details")!;
    await act(async () => {
      which().open = true;
      which().dispatchEvent(new Event("toggle"));
    });

    await press(page().getByRole("link", { name: "chapter 3, step 1" }));
    expect(which()).not.toHaveAttribute("open");
    await press(steps().getByRole("link", { name: "2 Bang the Drum" }));
    expect(which()).toHaveAttribute("open");
  });

  it("can end the story while the others go on", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [task, { ...task, leadsTo: undefined, last: true, when: ["if it is late"] }] });

    expect(wordsOf(page().getByRole("article"))).toMatch(/Only if it is late\..*The story ends here/);
    expect(page().getByRole("link", { name: "chapter 3, step 1" })).toBeInTheDocument();
  });

  it("is not known where the file does not say it", async () => {
    const [task] = questWithATask.answers[0].tasks;
    await openWith({ tasks: [{ ...task, objective: null }] });

    expect(page().getByText("Not known")).toBeInTheDocument();
  });
});

const learned: Outcome = { sort: "experience", things: [], names: [], amount: { value: 40 }, gain: true, does: [], opens: [] };

describe("the rewards", () => {
  /** The lines of what the game shows, and of what it does not. */
  const lines = () => {
    const all = wordsOf(page().getByRole("heading", { name: "Reward" }).parentElement)!;
    const [shown, notShown] = all.split("Also, though the game does not tell you:");
    return { shown, notShown };
  };

  it("has the losses first, each with its word", async () => {
    await openAt("/quests/Story_Reed_2_Loud");
    const { shown, notShown } = lines();

    expect(shown).toMatch(/^RewardSulking \(negative\), 3 turns, on Old Pike−1 Songs−1 Night Owls Population in your capitalSulking/);
    expect(shown).toContain("Wide Awake (mostly positive), 8 turns+4 Songs−2 Naps+1 Yawns−1 Beds1 more effect");
    expect(shown).toContain("+300 Copper instead if you already have it");
    // Nobody should learn of it only afterwards.
    expect(shown).toContain("Sulking (negative), permanent, though the game does not tell you−1 Songs");
    expect(notShown).toBe("Sweet Talk, Trait, permanent, unlocks Lamp Loan, as soon as the quest beginsYou lend a lamp. You hope.");
  });

  it("says of what the game calls neither good nor bad that it is both", async () => {
    const answer = structuredClone(questWithATask.answers[0]);
    delete answer.gives!.shown.find(({ mixed }) => mixed)!.gain;
    await openWith(answer);
    expect(lines().shown).toContain("Wide Awake (positive and negative), 8 turns+4 Songs");
  });

  it("calls an army an enemy only where the file does", async () => {
    const [, , { gives }] = fromStory("Story_Reed_3_Open")!.answers[0].tasks;
    const [army] = gives!.shown;
    await openWith({ gives: { shown: [{ ...army, sort: "enemyArmy", gain: false }], notShown: [] } });

    expect(page().getByText(/^An enemy army appears/)).toHaveTextContent("An enemy army appears: 2 × Heron, 2 Units that the game picks");
    expect(page().queryByText(/whose side it takes/)).not.toBeInTheDocument();
  });

  it("says of a line among gains that it is negative", async () => {
    const answer = structuredClone(questWithATask.answers[0]);
    const awake = answer.gives!.shown.find(({ mixed }) => mixed)!;
    awake.does[0].change = { how: "gives", of: ["food"] };
    awake.does[1].change = { how: "takes", of: ["food"] };
    await openWith(answer);

    expect(lines().shown).toContain("Wide Awake (mostly positive), 8 turns+4 Songs−2 Naps (negative)+1 Yawns");
  });

  it("has a condition behind what it is about, on the same line", async () => {
    const [loss] = questWithATask.answers[0].gives!.shown;
    await openWith({ gives: { shown: [learned, { ...loss, onlyIf: { text: "it is dark", factions: [] } }], notShown: [] } });

    expect(lines().shown).toBe("RewardSulking (negative), 3 turns, on Old Pike, if it is dark−1 Songs+40 Experience");
  });

  it("are of no use only to somebody who can get them", async () => {
    const noUseFor = quests.stories.map(({ faction }) => faction);
    await openWith({ gives: { shown: [{ ...learned, noUseFor }], notShown: [] } });

    expect(lines().shown).toBe("Reward+40 Experience, does nothing for the Reed Folk");
  });

  it("do not say it of somebody whom the condition leaves out", async () => {
    const [reed] = questWithATask.factions!;
    await openWith({ gives: { shown: [{ ...learned, noUseFor: [reed], onlyIf: { factions: [reed], not: true } }], notShown: [] } });

    expect(lines().shown).toBe("Reward+40 Experience, not for the Reed Folk");
  });

  it("names the pieces of which one comes", async () => {
    await openAt("/quests/Story_Reed_2_Loud");

    const pieces = page().getByText("Possible items").closest("details");
    expect(pieces?.parentElement).toHaveTextContent("One of 2 pieces of equipment");
    expect(within(pieces!).getAllByRole("listitem").map(wordsOf)).toEqual(["Fishing Rod, Fishers only", "Firefly"]);
  });

  it.each([
    [undefined, "+100 to 400 Copper Era 1 to 3: 100 / 200 / 400"],
    [2, "+200 Copper in Era 2Era 1 to 3: 100 / 200 / 400"],
    [5, "+400 Copper in Era 5Era 1 to 3: 100 / 200 / 400"],
  ])("has the amount for Era %s of My game", async (era, words) => {
    localStorage.setItem("myGame", JSON.stringify({ era }));
    await openAt("/quests/Story_Reed_1");

    expect(lines().shown).toContain(words);
  });

  it("says once that every task pacifies", async () => {
    await openAt("/quests/Quest_Marsh_1");

    expect(page().getByRole("heading", { name: "Reward" }).nextElementSibling).toHaveTextContent(
      /^The game does not tell you: ?\+7 Copper if somebody listens and your faction has the affinity.*\+3 Say, not for the Reed Folk$/,
    );
    expect(page().getByText("It also pacifies the minor faction that gives the quest.")).toBeInTheDocument();
    expect(wordsOf(page().getByText("Failure:").parentElement)).toBe("Failure: Somebody sings a wrong note.");
  });
});

describe("the way around a quest", () => {
  it("has the chapters of the story, and the steps of the open one", async () => {
    await openAt("/quests/Story_Reed_1_Next");

    expect(steps().getAllByRole("link").map(wordsOf)).toEqual([
      "1 Lights Out",
      "Step 1 Have at least 3 Flame Wicks for 1 turn",
      "Step 2 Blow it out or Hit the drum",
      "2 Hush Now",
      "2 Bang the Drum",
      "3 Three Knocks",
      "3 Somebody Is There",
      "3 Nobody Is There",
      "2 Barefoot",
    ]);
    expect(steps().getByRole("link", { current: "page" })).toHaveTextContent("Blow it out or Hit the drum");
    expect(steps().getByText("after a failure of chapter 2, step 1")).toBeInTheDocument();
    expect(within(page().getByRole("article")).getByRole("link", { name: "Reed Folk" })).toHaveAttribute("href", "/quests?faction=Faction_Reed#Story_Reed_1_Next");
  });

  it("is a button in a small window", async () => {
    onPhone();
    await openAt("/quests/Story_Reed_1_Next");

    await press(screen.getByRole("button", { name: "Quest list" }));
    await press(steps().getByRole("link", { name: /Hush Now/ }));
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Hush Now");
    expect(screen.queryByRole("group", { name: "The story of the Reed Folk" })).not.toBeInTheDocument();

    await press(screen.getByRole("button", { name: "Quest list" }));
    expect(screen.getByRole("link", { name: "Owl Court" })).toHaveAttribute("href", "/quests?faction=Faction_Owl");
  });

  it("has the other quests of its kind outside a story", async () => {
    await openAt("/quests/Side_Reed_1");

    const others = within(screen.getByRole("list", { name: "World Quests" }));
    expect(others.getAllByRole("link").map(wordsOf)).toEqual(["A Lost Slipper", "A Lost Slipper"]);
    expect(screen.getByRole("link", { name: "World Quests 2" })).toHaveAttribute("href", "/quests?kind=world");
    expect(wordsOf(page().getByText("Available to:").parentElement)).toBe("Available to: Reed Folk");
  });

  it.each([
    [["Reed Folk"], "Reed Folk and custom factions"],
    [["Lantern Guild", "Reed Folk"], "all factions except the Owl Court"],
    [[], "custom factions"],
  ])("says who can get it, or who cannot where those are fewer: %j", async (names, words) => {
    const factions = info.majorFactions.filter(({ name }) => names.includes(name));
    answers.mockImplementation((key) => Response.json({ ...fromStory(key), factions, customFaction: true }));
    await openAt("/quests/Side_Reed_1");
    expect(wordsOf(page().getByText("Available to:").parentElement)).toBe(`Available to: ${words}`);
  });
});

describe("a quest that cannot be shown as usual", () => {
  it("says that no player can reach it any more", async () => {
    await openWith({}, { reachable: false, group: undefined, place: undefined });

    expect(page().getByText("No player can reach this quest any more.")).toBeInTheDocument();
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Bang the Drum");
  });

  it("keeps its name and the story when it cannot be loaded, and is asked for again", async () => {
    await openAt("/quests/Story_Reed_1_Next");
    answers.mockReturnValueOnce(new Response(null, { status: 500 }));
    await press(within(answer("Hit the drum")).getByRole("link", { name: /^chapter 2/ }));

    expect(page().getByRole("alert")).toHaveTextContent("The quest could not be loaded.");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Bang the Drum");
    expect(steps().getByRole("link", { name: "3 Three Knocks" })).toBeInTheDocument();

    await press(page().getByRole("button", { name: "Try again" }));
    expect(page().getByText(/Give … something/)).toBeInTheDocument();
  });

  it("opens at the address of a step on the old page", async () => {
    await openAt("/quests/Story_Reed_1_Next/Branch_A/step-1?mode=strategy");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    expect(answer("Blow it out")).toBeInTheDocument();
  });

  it("says so when there is none with this address", async () => {
    await openAt("/quests/Quest_Nobody");

    expect(page().getByRole("alert")).toHaveTextContent("No quest has this address. All quests");
    expect(document.title).toBe("No such quest | Endless Legend 2");
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
