import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { AppRoutes } from "@/app/App";
import { events } from "@/game/answers/events";
import { info } from "@/game/answers/info";
import { quest } from "@/game/answers/quest";
import { quests } from "@/game/answers/quests";
import { questSearch } from "@/game/answers/questSearch";
import { questStory } from "@/game/answers/questStory";
import { forgetAll } from "@/game/load";
import type { QuestSearchAnswer } from "@/game/questSearchTypes";
import type { Outcome } from "@/game/questTypes";

/** What the server finds, for any words. */
const search = vi.fn<(asked: URLSearchParams) => Response>();
let found: QuestSearchAnswer;

const nothing = { found: 0, hits: [] };
const [storm] = events.events;

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  found = structuredClone(questSearch);
  search.mockReset().mockImplementation((asked) => Response.json({ ...found, q: asked.get("q") }));
  vi.stubGlobal("fetch", async (address: string) => {
    const [path, query] = address.replace("/api/game", "").split("?");
    if (path === "/search/quests") return search(new URLSearchParams(query));
    if (path === "/quests") return Response.json(quests);
    if (path === "/events") return Response.json(events);
    if (path === "/info") return Response.json(info);
    if (path.startsWith("/quests/stories/")) return Response.json(questStory);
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
  await screen.findByRole("main");
  await waitFor(() => expect(screen.queryByText(/^Loading/)).not.toBeInTheDocument());
  return router;
}

const box = () => screen.getByRole("searchbox", { name: "Search quests and events" });
const hits = async (name: "Quests" | "Events") => within(await screen.findByRole("region", { name: new RegExp(`^${name} \\d`) }));
const tabs = () => within(screen.getByRole("navigation", { name: "Quests and events" })).getAllByRole("link").map((tab) => tab.textContent);

describe("the search in quests and events", () => {
  it("asks once for words that are typed without a pause, and not for a single letter", async () => {
    await openAt("/quests");
    await userEvent.type(box(), "marsh");
    await hits("Quests");
    expect(search.mock.calls.map(([asked]) => asked.get("q"))).toEqual(["marsh"]);

    await userEvent.clear(box());
    await userEvent.type(box(), "m");
    expect(await screen.findByRole("heading", { name: /^\d+ quests$/ })).toBeInTheDocument();
    await new Promise((done) => setTimeout(done, 300));
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("shows with each hit what to do and what it brings, and both tabs say how many they have", async () => {
    found.events = { found: 2, hits: [{ row: storm, spot: { in: "answer", answer: 0 } }] };
    await openAt("/quests?q=marsh");

    const third = (await hits("Quests")).getAllByRole("link", { name: "The Third Voice" })[0].closest("tr");
    expect(third).toHaveTextContent(/^The Third VoicePacification QuestMarsh Choir/);
    expect(third).toHaveTextContent("Twin Mirror");
    expect((await hits("Events")).getByRole("link", { name: storm.ref.name })).toBeInTheDocument();
    expect(tabs()).toEqual(["Quests (3)", "Events (2)"]);
  });

  it("begins with what the open tab is about", async () => {
    found.events = { found: 1, hits: [{ row: storm, spot: { in: "name" } }] };
    // What the server has sent stands over the page until that is there.
    document.body.insertAdjacentHTML("beforeend", '<div id="sent"></div>');
    await openAt("/quests?view=events&q=marsh");
    expect(document.getElementById("sent")).toBeNull();

    await hits("Quests");
    expect(screen.getAllByRole("region").map((list) => list.querySelector("h2")?.textContent)).toEqual(["Events 1", "Quests 3"]);
  });

  it("puts the task with the words first, with its own reward", async () => {
    const outcome: Outcome = { sort: "heroJoins", things: [], names: ["Heron"], does: [], opens: [], gain: true };
    const [{ row }] = found.quests.hits;
    const [answer] = row.answers;
    const [task] = answer.tasks;
    const ask = (words: string, who: string) => ({
      ...task,
      atOnce: undefined,
      objective: [{ text: words }],
      gives: { shown: [{ ...outcome, names: [who] }], notShown: [] },
    });
    row.answers = [{ ...answer, gives: undefined, tasks: [ask("Light the lamp", "Heron"), ask("Cross the marsh", "Otter")] }];
    found.quests = { found: 1, hits: [{ row, spot: { in: "task", answer: 0, task: 1, line: "Cross the marsh" } }] };
    await openAt("/quests?q=marsh");

    const [, hit] = (await hits("Quests")).getAllByRole("row");
    expect(hit).toHaveTextContent(/Cross the marshReward: Otter joins you.*or Light the lamp.*Heron joins you/);
  });

  it("shows the sentence where the words are only said", async () => {
    found.quests.hits[0].spot = { in: "talk", answer: 0, line: "The marsh does not forget." };
    await openAt("/quests?q=marsh");

    expect((await hits("Quests")).getByText("“The marsh does not forget.”")).toBeInTheDocument();
  });

  it("names the piece that was found in a lot", async () => {
    const [{ row }] = found.quests.hits;
    const things = ["Reed Hat", "Marsh Boots"].map((name) => ({ kind: "equipment" as const, key: name, name }));
    row.answers[0].gives = { shown: [{ sort: "equipment", oneOf: true, things, names: [], does: [], opens: [], gain: true }], notShown: [] };
    found.quests = { found: 1, hits: [{ row, spot: { in: "reward", answer: 0, line: "Marsh Boots" } }] };
    await openAt("/quests?q=marsh");

    expect((await hits("Quests")).getByText("Marsh Boots is one of the pieces")).toBeInTheDocument();
  });

  it("says when these are not all, shows the others on a press and goes on there", async () => {
    const [hit] = found.quests.hits;
    const { place } = questStory.steps[0];
    const many = Array.from({ length: 31 }, (_, index) => ({
      ...hit,
      row: { ...hit.row, ref: { ...hit.row.ref, key: `Quest_${index}` }, place: { ...place, step: index } },
    }));
    search.mockImplementation((params) => {
      const most = Number(params.get("most") ?? 20);
      return Response.json({ ...found, q: params.get("q"), quests: { found: 31, hits: many.slice(0, most) } });
    });
    const router = await openAt("/quests?q=marsh");

    expect((await hits("Quests")).getByText(/^These are the best 20 of 31\. With more words there are fewer\./)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Show all 31" }));
    expect((await hits("Quests")).getAllByRole("row")).toHaveLength(32);
    expect((await hits("Quests")).getAllByRole("row")[21]).toContainElement(document.activeElement as HTMLElement);
    expect(screen.queryByText(/These are the best/)).not.toBeInTheDocument();
    expect(router.state.location.search).toBe("?q=marsh");
  });

  it("puts a step of the road after a failure behind the same step of the story", async () => {
    const [hit] = found.quests.hits;
    const { place } = questStory.steps[0];
    const copy = { ...hit.row, ref: { ...hit.row.ref, key: "Quest_Again" }, place: { ...place, afterFailure: true as const } };
    const alone = { ...copy, ref: { ...copy.ref, key: "Quest_Alone" }, place: { ...copy.place, step: 9 } };
    found.quests = { found: 3, hits: [{ ...hit, row: copy }, { ...hit, row: { ...hit.row, place } }, { ...hit, row: alone }] };
    await openAt("/quests?q=marsh");

    const [, both, other] = (await hits("Quests")).getAllByRole("row");
    expect(within(both).getByRole("link", { name: "Also after a failure" })).toHaveAttribute("href", "/quests/Quest_Again");
    expect(other).toHaveTextContent("step 9, after a failure");
  });

  it("looks first for whom the reader plays, or whose story is open", async () => {
    await openAt("/quests?faction=Faction_Owl&q=marsh");
    await hits("Quests");
    expect(search.mock.calls[0][0].get("faction")).toBe("Faction_Owl");
  });

  it("says when nothing has the words, and goes back to the story without them", async () => {
    found = { q: "", quests: nothing, events: nothing };
    const router = await openAt("/quests?faction=Faction_Reed&q=zebra");

    expect(await screen.findByText(/^Nothing found/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(await screen.findByRole("heading", { name: "The story of the Reed Folk" })).toHaveFocus();
    expect(router.state.location.search).toBe("?faction=Faction_Reed");
    expect(box()).toHaveValue("");
  });

  it("can be tried again when it has failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    search.mockImplementationOnce(() => new Response(null, { status: 500 }));
    await openAt("/quests?q=marsh");

    expect(await screen.findByRole("alert")).toHaveTextContent("The search could not be loaded.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await hits("Quests");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the keyboard in the box while the page below it changes", async () => {
    await openAt("/quests?faction=Faction_Reed");
    await userEvent.type(box(), "marsh");
    await hits("Quests");
    expect(box()).toHaveFocus();

    await userEvent.clear(box());
    expect(await screen.findByRole("heading", { name: "The story of the Reed Folk" })).toBeInTheDocument();
    expect(box()).toHaveFocus();
  });

  it("is still there when one comes back from a hit", async () => {
    const router = await openAt("/quests");
    await userEvent.type(box(), "marsh");
    await userEvent.click((await hits("Quests")).getAllByRole("link", { name: "The Third Voice" })[0]);
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/quests\/Quest_Marsh/));

    await act(() => router.navigate(-1));
    expect(box()).toHaveValue("marsh");
    await hits("Quests");
  });
});
