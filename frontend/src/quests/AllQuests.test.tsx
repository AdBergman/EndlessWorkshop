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
const list = vi.fn<() => Response>();
let others: QuestRow[];

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  others = structuredClone(quests.others);
  list.mockReset().mockImplementation(() => Response.json({ ...quests, others }));
  vi.stubGlobal("fetch", async (address: string) => {
    const path = address.replace("/api/game", "");
    if (path === "/quests") return list();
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
const fold = (name: string) => page().getByText(name).closest("details")!;
/** What a quest says, one for each of its rows. */
const rowsOf = (name: string) => within(page().getByRole("link", { name }).closest("li")!).getAllByRole("listitem", { hidden: true }).map(wordsOf);
const questsIn = (name: string) => [...fold(name).querySelectorAll("a[href^='/quests/']")].map(({ textContent }) => textContent);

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

describe("the way in to the quests", () => {
  it("has the story of every faction, and the other quests by where they come from", async () => {
    const router = await openAt("/quests");

    expect(page().getAllByRole("link", { name: /chapter/ }).map(wordsOf)).toEqual([
      "Lantern Guild2 chapters · 1 choice",
      "Owl Court1 chapter",
      "Reed Folk3 chapters · 3 choices",
    ]);
    expect(wordsOf(fold("World Quests").querySelector("summary"))).toBe("World Quests 2 · From Curiosities and Heroes of the world");
    expect(wordsOf(fold("Pacification Quests").querySelector("summary"))).toBe("Pacification Quests 2 · From villages, for a Parley");
    expect(questsIn("World Quests")).toEqual(["A Lost Slipper", "A Lost Slipper"]);
    // The game of the tests has none.
    expect(page().queryByText("Saiadha's Awakening Quest")).not.toBeInTheDocument();

    await press(page().getByRole("link", { name: /Owl Court/ }));
    expect(addressOf(router)).toBe("/quests?faction=Faction_Owl");
    expect(page().getByRole("heading", { level: 2, name: "The story of the Owl Court" })).toHaveFocus();
    await act(async () => userEvent.selectOptions(screen.getByRole("combobox", { name: "Faction" }), "All factions"));
    expect(addressOf(router)).toBe("/quests");
    expect(page().getByRole("heading", { level: 2, name: "Faction Quests" })).toHaveFocus();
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

    expect(wordsOf(page().getByRole("link", { name: "The Third Voice" }).parentElement)).toBe("The Third VoiceMarsh Choir");
    expect(rowsOf("The Third Voice")).toEqual([
      "Ring the bell Only the Pacification",
      "Carry the bell Fails if the bell falls.+40 Experience",
      "Sell the bell With this task no Pacification.+40 Experience",
    ]);
    expect(page().getByText("Of several tasks the game picks one when the quest begins.")).toBeInTheDocument();
    expect(wordsOf(page().getByText("Fails when:").parentElement)).toBe("Fails when: Somebody sings a wrong note.");
    // Only one of the two ends like that.
    expect(page().queryByText("Cancelled when:")).not.toBeInTheDocument();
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
      ["step 3 of 3", "step 1 of 3", "step 2 of 3"].map((words) => `The Long Yawn${words}Reed Folk and a faction of your own`),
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

    const short = (name: string) => wordsOf(page().getByRole("link", { name }).closest("li"));
    expect(short("A Lost Slipper")).toBe("A Lost SlipperLook under the bed or another task, the game decides");
    expect(short("Two Doors")).toBe("Two DoorsLeft · Right");
  });

  it("finds the place again after a look at a quest", async () => {
    const router = await openAt("/quests");
    await act(async () => {
      fold("Pacification Quests").open = true;
      fold("Pacification Quests").dispatchEvent(new Event("toggle"));
    });
    await press(page().getAllByRole("link", { name: "The Third Voice" })[0]);
    expect(addressOf(router)).toBe("/quests/Quest_Marsh_1");
    await act(async () => router.navigate(-1));
    expect(fold("Pacification Quests")).toHaveAttribute("open");
    expect(fold("World Quests")).not.toHaveAttribute("open");
  });

  it("can be asked for again", async () => {
    list.mockImplementation(() => new Response(null, { status: 503 }));
    await openAt("/quests");
    expect(page().getByRole("alert")).toHaveTextContent("The quests could not be loaded.");

    list.mockImplementation(() => Response.json(quests));
    await press(page().getByRole("button", { name: "Try again" }));
    await loaded();
    expect(page().getByRole("link", { name: /Reed Folk/ })).toBeInTheDocument();
  });
});

describe("the other quests below a story", () => {
  it("are those that the faction can get", async () => {
    await openAt("/quests?faction=Faction_Lantern");

    expect(page().getByRole("heading", { level: 2, name: "Other quests for the Lantern Guild" })).toBeInTheDocument();
    expect(wordsOf(page().getByText("World Quests").parentElement)).toBe("World Quests None for the Lantern Guild");
    expect(questsIn("Pacification Quests")).toEqual(["The Third Voice", "The Third Voice"]);
  });

  it("are asked for after the story, and can be asked for again", async () => {
    list.mockImplementation(() => new Response(null, { status: 503 }));
    await openAt("/quests?faction=Faction_Reed");
    expect(page().getByRole("alert")).toHaveTextContent("The other quests could not be loaded.");
    expect(page().getByRole("heading", { name: "3 Three Knocks" })).toBeInTheDocument();

    list.mockImplementation(() => Response.json(quests));
    await press(page().getByRole("button", { name: "Try again" }));
    expect(questsIn("World Quests")).toHaveLength(2);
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
    expect(page().getByRole("heading", { level: 2, name: "The story of the Lantern Guild" })).toBeInTheDocument();
  });

  it("does not change the quest that is open", async () => {
    const router = await openAt("/quests/Story_Reed_1_Next");
    await choose("Lantern Guild");
    expect(addressOf(router)).toBe("/quests/Story_Reed_1_Next");
  });
});
