import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { search as backendAnswer } from "@/game/answers/search";
import { forgetAll } from "@/game/load";
import { MyGameContext, type MyGame } from "@/game/myGame";
import type { QuestPlace } from "@/game/questTypes";
import type { Hit, SearchAnswer } from "@/game/types";
import { SearchDialog } from "./SearchDialog";

const unit = (name: string): Hit => ({ ref: { kind: "unit", key: name, name } });
const onClose = vi.fn();
/** What the server still owes, by question. */
const owed = new Map<string, (response: Response) => void>();

beforeEach(() => {
  forgetAll();
  owed.clear();
  onClose.mockReset();
  vi.stubGlobal("fetch", (path: string) => {
    const question = new URLSearchParams(path.split("?")[1]).get("q") ?? "";
    return new Promise((resolve) => owed.set(question, resolve));
  });
  // jsdom has no dialogs yet.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => vi.unstubAllGlobals());

let router: ReturnType<typeof createMemoryRouter>;

function openSearch(game: MyGame = {}) {
  const dialog = (
    <MyGameContext value={[game, () => undefined]}>
      <SearchDialog onClose={onClose} />
    </MyGameContext>
  );
  router = createMemoryRouter([{ path: "*", element: dialog }], { initialEntries: ["/start"] });
  render(<RouterProvider router={router} />);
  return () => router.state.location.pathname + router.state.location.search;
}

const type = (keys: string) => userEvent.type(screen.getByRole("combobox"), keys);
const isAsked = (question: string) => waitFor(() => expect(owed.has(question)).toBe(true));
const answer = (question: string, ...hits: Hit[]) =>
  act(async () => owed.get(question)?.(Response.json({ q: question, all: hits.length, kinds: [], hits } satisfies SearchAnswer)));
const names = () => screen.queryAllByRole("option").map((row) => row.querySelector("strong")?.textContent);
const chosen = () => screen.getByRole("combobox").getAttribute("aria-activedescendant");

describe("the search over all sections", () => {
  it("ends with the way to everything that it has found", async () => {
    const address = openSearch();
    await type("light");
    await isAsked("light");
    await act(async () => owed.get("light")?.(Response.json({ ...backendAnswer, all: 98 } satisfies SearchAnswer)));
    await userEvent.click(screen.getByRole("link", { name: "All 98 for “light” in the Codex" }));
    expect(address()).toBe("/codex?q=light");
    expect(onClose).toHaveBeenCalled();
  });

  it("tells the steps of a story apart", async () => {
    const faction = { kind: "majorFaction", key: "Faction_Reed", name: "Reed Folk" } as const;
    const step = (key: string, place: Partial<QuestPlace>, line: string): Hit => ({
      ref: { kind: "quest", key, name: "Lights Out" },
      place: { faction, chapter: 4, step: 2, after: [], ...place },
      line,
    });
    openSearch();
    await type("lights out");
    await isAsked("lights out");
    await answer("lights out", step("A", {}, "Blow / Drum"), step("B", { after: ["Trust", "Hope"] }, "Sit / Run"), step("C", { afterFailure: true }, "Blow / Drum"));

    const [first, second, third] = screen.getAllByRole("option");
    expect(first).toHaveTextContent("Lights OutReed FolkChapter 4, step 2Blow / DrumQuest");
    expect(second).toHaveTextContent("Lights OutReed FolkChapter 4, step 2 after Trust or HopeSit / RunQuest");
    expect(third).toHaveTextContent("Lights OutReed FolkChapter 4, step 2, only after a failureBlow / DrumQuest");
  });

  it("tells two statuses of the same name apart", async () => {
    const immobile = (key: string, more: Partial<Hit>): Hit => ({ ref: { kind: "status", key, name: "Immobile" }, ...more });
    openSearch();
    await type("immobile");
    await isAsked("immobile");
    await answer("immobile", immobile("A", { on: "army" }), immobile("B", { on: "unit", inBattle: true }));

    const [onTheMap, inBattle] = screen.getAllByRole("option");
    expect(onTheMap).toHaveTextContent("ImmobileStatus on an Army");
    expect(inBattle).toHaveTextContent("ImmobileStatus on a Unit, in battle");
  });

  it("shows what was found with its kind, its faction and the words that match", async () => {
    openSearch();
    await type("light");
    await isAsked("light");
    await answer("light", ...backendAnswer.hits);

    expect(names()).toEqual(backendAnswer.hits.map((hit) => hit.ref.name));
    const row = (name: string) => screen.getAllByRole("option")[names().indexOf(name)];
    const lighthouse = row("Lighthouse");
    expect(lighthouse).toHaveTextContent("LighthouseLantern GuildTorchbearer; GlowUnlocked by Oil Level, step 2Unit");
    expect(lighthouse).toHaveAttribute("href", "/units?open=Unit_Lighthouse");
    expect(row("Ground Lens")).toHaveTextContent("Light ×2 for each LampTechnology");
    expect(row("First Light")).toHaveAttribute("href", "/codex?view=winning#deed-Deed_First");
  });

  it("shows the key of the game where only that has the word", async () => {
    openSearch();
    await type("teamplayer");
    await isAsked("teamplayer");
    await answer("teamplayer", { ref: { kind: "ability", key: "Ability_TeamPlayer_1", name: "Lend a Hand" }, byKey: true });
    expect(screen.getByRole("option")).toHaveTextContent("Lend a HandAbility_TeamPlayer_1Ability");
  });

  it("finds the pages of the site first, also by a question", async () => {
    const address = openSearch();
    await type("how do I win");
    await isAsked("how do I win");
    await answer("how do I win", unit("Windmill"));
    expect(names()).toEqual(["Victory", "Windmill"]);
    expect(screen.getAllByRole("option")[0]).toHaveTextContent("Page");

    await type("{Enter}");
    await waitFor(() => expect(address()).toBe("/codex?view=winning"));
  });

  it("opens a thing with the faction that the reader plays, also with Enter alone", async () => {
    const address = openSearch({ faction: { key: "Faction_Reed", name: "Reed Folk" }, era: 2 });
    await type("feet");
    await isAsked("feet");
    await answer("feet", { ref: { kind: "technology", key: "Tech_Feet", name: "Dry Feet" } });
    expect(screen.getByRole("option")).toHaveAttribute("href", "/tech?open=Tech_Feet&faction=Faction_Reed");
    await type("{Enter}");
    await waitFor(() => expect(address()).toBe("/tech?open=Tech_Feet&faction=Faction_Reed"));
  });

  it("has the first row chosen from the start, and opens the one that the arrows chose", async () => {
    const address = openSearch();
    await type("mo");
    await isAsked("mo");
    await answer("mo", unit("Moth"), unit("Moss"), unit("Mole"));

    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Moth");
    await type("{ArrowDown}");
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Moss");
    expect(chosen()).toBe(screen.getByRole("option", { selected: true }).id);
    await type("{ArrowUp}{ArrowUp}");
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Mole");
    await type("{Enter}");
    expect(address()).toBe("/units?open=Mole");
    expect(onClose).toHaveBeenCalled();
    // Not at the button of the search: the page brings the keyboard to what was found.
    expect(document.body).toHaveFocus();
  });

  it("tells an entry what was searched for, so that the rest of it stands beside it", async () => {
    openSearch();
    await type("mo");
    await isAsked("mo");
    const thing: Hit["ref"] = { kind: "trait", key: "Moody", name: "Moody" };
    await answer("mo", { ref: thing });
    await type("{Enter}");
    await waitFor(() => expect(router.state.location.search).toBe("?view=entry&entry=Moody"));
    expect(router.state.location.state).toEqual({ thing, from: { name: "“mo”", address: "/codex?q=mo", steps: 0 } });
  });

  it("waits with Enter for the answer to everything that is typed", async () => {
    const address = openSearch();
    await type("mo");
    await isAsked("mo");
    await type("ss{Enter}");
    await answer("mo", unit("Moth"));
    expect(names()).toEqual(["Moth"]);
    expect(address()).toBe("/start");

    await answer("moss", unit("Moss"));
    expect(address()).toBe("/units?open=Moss");
  });

  it("forgets an Enter when more is typed", async () => {
    const address = openSearch();
    await type("mo");
    await isAsked("mo");
    await type("{Enter}s");
    await answer("mo", unit("Moth"));
    expect(names()).toEqual(["Moth"]);
    expect(address()).toBe("/start");
  });

  it("never lets an old answer replace a newer one", async () => {
    openSearch();
    await type("mo");
    await isAsked("mo");
    await type("ss");
    await isAsked("moss");
    await answer("moss", unit("Moss"));
    await answer("mo", unit("Moth"));
    expect(names()).toEqual(["Moss"]);
  });

  it("keeps the last list, and the choice in it, until the next one arrives", async () => {
    openSearch();
    await type("mo");
    await isAsked("mo");
    await answer("mo", unit("Moth"), unit("Moss"));
    await type("s");
    await isAsked("mos");
    expect(names()).toEqual(["Moth", "Moss"]);

    await type("{ArrowDown}");
    await answer("mos", unit("Moss"), unit("Mossback"));
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Moss");
  });

  it("says that it searches when the first answer takes long", async () => {
    openSearch();
    await type("moss");
    await isAsked("moss");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(await screen.findByText("Searching…")).toBeInTheDocument();

    await answer("moss", unit("Moss"));
    expect(screen.queryByText("Searching…")).not.toBeInTheDocument();
  });

  it("says when nothing is found, and tries again after a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const address = openSearch();
    await type("xyzzy");
    await isAsked("xyzzy");
    await answer("xyzzy");
    expect(screen.getByRole("status")).toHaveTextContent("Nothing found for “xyzzy”.");

    await userEvent.clear(screen.getByRole("combobox"));
    await type("moss");
    await isAsked("moss");
    await act(async () => owed.get("moss")?.(new Response(null, { status: 503 })));
    expect(screen.getByRole("status")).toHaveTextContent("The search does not answer at the moment.");
    owed.clear();
    await type("{Enter}");
    await isAsked("moss");
    await answer("moss", unit("Moss"));
    expect(address()).toBe("/units?open=Moss");
  });
});
