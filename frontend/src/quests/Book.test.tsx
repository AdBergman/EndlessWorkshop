import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questStory } from "@/game/answers/questStory";
import { questWithATask } from "@/game/answers/questWithATask";
import { forgetAll } from "@/game/load";
import type { QuestAnswer, QuestAnswerOption, QuestTask, Talk, TalkPage } from "@/game/questTypes";
import type { Ref } from "@/game/types";

const reed: Ref = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" };
const owl: Ref = { kind: "majorFaction", key: "Faction_Owl", name: "Owl Court" };

const says = (text: string, page: Partial<TalkPage> = {}): TalkPage => ({
  by: { role: "leader", name: "Old Pike" },
  text: [{ text }],
  onlyFor: [],
  notFor: [],
  onlyWith: [],
  insteadOf: [],
  ...page,
});
const told = (text: string) => says(text, { by: { role: "narrator" } });

const task = (objective: string, to?: string): QuestTask => ({
  ...questWithATask.answers[0].tasks[0],
  objective: [{ text: objective }],
  action: undefined,
  ...(to ? { leadsTo: { quest: { kind: "quest", key: to, name: "Lights Out" } } } : { leadsTo: undefined, last: true }),
});

/** A quest of a small story. One answer for each list of tasks. */
function step(key: string, number: number, opening: TalkPage[], answers: QuestAnswerOption[], talks: Partial<Talk>[]): QuestAnswer {
  return {
    ...quest,
    ref: { kind: "quest", key, name: number < 3 ? "Lights Out" : "Three Knocks" },
    text: [{ text: number < 3 ? "It is dark." : "Somebody knocks." }],
    place: { faction: reed, chapter: number < 3 ? 1 : 2, step: number < 3 ? number : 1, after: [] },
    question: [],
    opening,
    answers,
    talks: talks.map((talk) => ({ answer: 0, tasks: [0], before: [], after: [], ...talk })),
  };
}

let known: QuestAnswer[];
const failing = new Set<string>();

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  failing.clear();
  known = [
    step(
      "Reed_1",
      1,
      [told("A cold night."), says("Who took the lamp?")],
      [
        { word: "Search", tasks: [task("Find 2 Lamps", "Reed_2")] },
        { word: "Sleep", tasks: [task("End the turn", "Reed_2")] },
      ],
      [
        { answer: 0, before: [says("Then look!")], after: [says("Found it.")] },
        { answer: 1, before: [says("Then rest.")], after: [says("Morning.")] },
      ],
    ),
    step("Reed_2", 2, [says("It still burns.")], [{ tasks: [task("Carry it home", "Reed_3")] }], [{ after: [told("The road was long.")] }]),
    step("Reed_3", 3, [says("Listen.")], [{ tasks: [task("Open the door")] }], [{ after: [says("Nobody.")] }]),
  ];
  const story = { ...questStory, afterFailure: [], steps: known.map(({ ref, place, answers }) => ({ quest: ref, place: place!, answers, roads: [] })) };
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return Response.json(quests);
    if (path === "/quests/stories/Faction_Reed") return Response.json(story);
    const found = known.find(({ ref }) => path === `/quests/${ref.key}`);
    if (failing.has(path)) return new Response(null, { status: 500 });
    return found ? Response.json(found) : new Response(null, { status: 404 });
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

const press = (target: Element) => act(async () => userEvent.click(target));
const page = () => within(screen.getByRole("main"));
const button = (name: string) => page().getByRole("button", { name });
/** Everything in the book that a reader sees, in its order. */
const words = () => {
  const book = document.querySelector("section[id^=read-]")!.parentElement!.cloneNode(true) as Element;
  book.querySelectorAll("details > :not(summary), details").forEach((fold) => (fold.textContent = fold.querySelector("summary")?.textContent ?? ""));
  return book.textContent!.replace(/\s+/g, " ");
};
/** These stand in the book, one after the other. */
function expectInOrder(...expected: string[]) {
  let rest = words();
  for (const one of expected) {
    expect(rest).toContain(one);
    rest = rest.slice(rest.indexOf(one) + one.length);
  }
}
const readAs = () => page().getByRole<HTMLSelectElement>("combobox", { name: "Read as" });

describe("the book", () => {
  it("begins with the first line of the story and stops where the player answers", async () => {
    const router = await openAt("/quests?faction=Faction_Reed");
    await press(page().getByRole("link", { name: "Read it from the beginning" }));

    expect(router.state.location.pathname + router.state.location.search).toBe("/quests/Reed_1?mode=lore");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
    expectInOrder("It is dark.", "A cold night.", "Old Pike", "Who took the lamp?", "What do you answer?", "Search", "Sleep");
    expect(words()).not.toContain("Then look!");
    expect(words()).not.toContain("It still burns.");
  });

  it("goes on below the answer, over all steps that ask nothing, to the end", async () => {
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));

    expect(button("Search")).toHaveAttribute("aria-pressed", "true");
    expectInOrder("Search", "Then look!", "What to do: Find 2 Lamps", "Found it.", "Chapter 1, step 2", "It still burns.", "Carry it home", "The road was long.");
    expectInOrder("The road was long.", "Chapter 2, step 1", "Three Knocks", "Somebody knocks.", "Listen.", "Open the door", "Nobody.", "The story ends here.");
    expect(words().match(/It is dark\./g)).toHaveLength(1);
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Lights Out");
  });

  it("brings the keyboard to the first new line", async () => {
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));
    expect(document.activeElement).toHaveTextContent(/^Old Pike Then look!$/);

    await press(button("Sleep"));
    expect(document.activeElement).toHaveTextContent(/^Old Pike Then rest.$/);
  });

  it("is written anew by the other answer", async () => {
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));
    await press(button("Sleep"));

    expectInOrder("Then rest.", "End the turn", "Morning.", "It still burns.");
    expect(words()).not.toContain("Then look!");
  });

  it("takes the address along, and Back leaves it", async () => {
    const router = await openAt("/quests?faction=Faction_Reed");
    await press(page().getByRole("link", { name: "Read it from the beginning" }));
    await press(button("Search"));
    expect(router.state.location.pathname).toBe("/quests/Reed_2");

    await press(button("Sleep"));
    await act(async () => router.navigate(-1));
    expect(page().getByRole("heading", { name: "The story of the Reed Folk" })).toBeInTheDocument();
  });

  it("leads to the answers of a step and is still open after Back", async () => {
    const router = await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));
    await press(within(page().getByRole("region", { name: "Chapter 2, step 1" })).getByRole("link", { name: "Objectives" }));
    expect(router.state.location.pathname + router.state.location.search).toBe("/quests/Reed_3");
    expect(page().getByRole("heading", { level: 1 })).toHaveTextContent("Three Knocks");
    expect(page().queryByText("Nobody.")).not.toBeInTheDocument();

    await act(async () => router.navigate(-1));
    expect(button("Search")).toHaveAttribute("aria-pressed", "true");
    expectInOrder("Then look!", "Nobody.");
  });

  it("can be read from any step, and from there from the beginning", async () => {
    const router = await openAt("/quests/Reed_2");
    await press(page().getByRole("link", { name: "Dialogue" }));
    expect(words()).not.toContain("Who took the lamp?");
    expectInOrder("It still burns.", "Listen.");

    await press(page().getByRole("link", { name: "Read it from the beginning" }));
    expect(router.state.location.pathname).toBe("/quests/Reed_1");
    expect(words()).toContain("Who took the lamp?");
    expect(words()).not.toContain("It still burns.");
  });

  it("stays a book when another step is chosen beside it", async () => {
    const router = await openAt("/quests/Reed_1?mode=lore");
    await press(within(screen.getByRole("group", { name: "The story of the Reed Folk" })).getByRole("link", { name: "2 Three Knocks" }));
    expect(router.state.location.pathname + router.state.location.search).toBe("/quests/Reed_3?mode=lore");
    expectInOrder("Listen.", "Nobody.");
  });

  it("keeps what is read when the next part does not come", async () => {
    failing.add("/quests/Reed_2");
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));
    expect(page().getByRole("alert")).toHaveTextContent("The next part could not be loaded.");
    expect(words()).toContain("Found it.");

    failing.clear();
    await press(button("Try again"));
    expect(words()).toContain("It still burns.");
  });
});

describe("pages that not everybody sees", () => {
  const dark = { text: "if no lamp burns" };
  const light = { text: "if a lamp burns" };
  const either = (first: TalkPage, second: TalkPage) => [
    { ...first, insteadOf: [1] },
    { ...second, insteadOf: [0] },
  ];

  it("tell one case, the same in all steps, and keep the other in a fold", async () => {
    known[0].opening = either(says("So dark here.", { onlyIf: dark }), says("So bright here.", { onlyIf: light }));
    known[1].opening = either(says("Bright as ever.", { onlyIf: light }), says("Dark as ever.", { onlyIf: dark }));
    known[2].opening = [says("My eyes hurt.", { onlyIf: light }), says("Listen.")];
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));

    expectInOrder("So dark here.", "Said in another case", "Dark as ever.", "Said in another case", "Three Knocks", "Said in another case", "Listen.");
    for (const other of ["So bright here.", "Bright as ever.", "My eyes hurt."]) expect(words()).not.toContain(other);
    expect(page().getAllByText("Said in another case")[1].closest("details")).toHaveTextContent("Only if a lamp burns:Old Pike Bright as ever.");
  });

  it("are one where all cases say the same", async () => {
    known[0].opening = either(says("So dark here.", { onlyIf: dark }), says("So dark here.", { onlyIf: light }));
    await openAt("/quests/Reed_1?mode=lore");
    expect(page().getAllByText("So dark here.")).toHaveLength(1);
    expect(words()).not.toMatch(/another case|Not always/);
  });

  it("say so where nothing stands instead of them", async () => {
    known[0].opening = [says("So dark here.", { onlyIf: dark })];
    await openAt("/quests/Reed_1?mode=lore");
    expect(page().getByText("Not always said").closest("details")).toHaveTextContent("Only if no lamp burns.");
  });

  it("say who else must play, and nothing that a reader could press where the game has no words", async () => {
    known[0].opening = [
      says("The owls are here.", { onlyWith: [{ faction: owl, other: true }], onlyIf: dark }),
      says("Reeds everywhere.", { onlyWith: [{ faction: reed }] }),
      says("Somebody hums.", { onlyIf: {} }),
    ];
    await openAt("/quests/Reed_1?mode=lore");
    const [owls, reeds, hums] = page().getAllByText("Not always said");
    expect(owls.closest("details")).toHaveTextContent("Only if another empire plays the Owl Court and if no lamp burns.");
    expect(reeds.closest("details")).toHaveTextContent("Only if an empire in the game plays the Reed Folk.");
    expect(hums.closest("details")).toBeNull();
  });

  it("are those of one faction, and say whose they are", async () => {
    Object.assign(known[0], { factions: [reed, owl], customFaction: true });
    known[0].opening = [says("We of the reeds.", { onlyFor: [reed] }), says("We of the owls.", { onlyFor: [owl] }), says("We others.", { notFor: [reed, owl] }), says("Who?")];
    localStorage.setItem("myGame", JSON.stringify({ faction: owl }));
    await openAt("/quests/Reed_1?mode=lore");

    expect(readAs()).toHaveDisplayValue("Owl Court");
    expectInOrder("Only for the Owl Court", "We of the owls.", "Who?");
    expect(words()).not.toMatch(/reeds|others/);

    await act(async () => userEvent.selectOptions(readAs(), "Reed Folk"));
    expectInOrder("Only for the Reed Folk", "We of the reeds.", "Who?");
    expect(words()).not.toMatch(/owls|others/);

    await act(async () => userEvent.selectOptions(readAs(), "A faction of your own"));
    expectInOrder("Not for the Reed Folk and the Owl Court", "We others.", "Who?");
  });

  it("need no choice of a faction where everybody sees the same", async () => {
    await openAt("/quests/Reed_1?mode=lore");
    expect(page().queryByRole("combobox", { name: "Read as" })).not.toBeInTheDocument();
  });
});

describe("talk that depends on the task", () => {
  it("is that of the first one until another is chosen", async () => {
    known[2].answers = [{ tasks: [task("Open the door"), task("Look outside")] }];
    known[2].talks = [
      { answer: 0, tasks: [0], before: [says("The handle!")], after: [] },
      { answer: 0, tasks: [1], before: [says("The window!")], after: [] },
    ];
    await openAt("/quests/Reed_3?mode=lore");
    expectInOrder("What is said depends on the task that the game picks:", "The handle!", "What to do: Open the door");
    expect(words()).not.toContain("The window!");

    await press(button("Look outside"));
    expectInOrder("The window!", "What to do: Look outside", "The story ends here.");
    expect(words()).not.toContain("The handle!");
    expect(document.activeElement).toHaveTextContent(/^Old Pike The window!$/);
  });

  it("can differ for one task, too", async () => {
    known[2].talks = [
      { answer: 0, tasks: [0], before: [says("The handle!")], after: [says("Nobody.")] },
      { answer: 0, tasks: [0], before: [says("The hinges!")], after: [says("Nobody.")] },
    ];
    await openAt("/quests/Reed_3?mode=lore");
    expect(page().getAllByText("Said in another case")).toHaveLength(1);
    expect(page().getByText("Said in another case").closest("details")).toHaveTextContent("The hinges!");
  });

  it("goes on where a step comes again until it has another task", async () => {
    known[1].answers = [{ tasks: [task("Wait", "Reed_2"), task("Carry it home", "Reed_3")] }];
    await openAt("/quests/Reed_2?mode=lore");
    expectInOrder("It still burns.", "What to do: Wait", "Listen.");
  });

  it("stops where the road comes back to a step that was read", async () => {
    known[2].answers = [{ tasks: [task("Open the door", "Reed_1")] }];
    await openAt("/quests/Reed_1?mode=lore");
    await press(button("Search"));
    expectInOrder("Nobody.", "From here it goes back to Lights Out.");
    expect(page().getAllByRole("button", { name: "Search" })).toHaveLength(1);
  });
});
