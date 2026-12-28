import { act, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { cities } from "@/game/answers/cities";
import { info } from "@/game/answers/info";
import { technologies as backendAnswer } from "@/game/answers/technologies";
import { units } from "@/game/answers/units";
import { forgetAll } from "@/game/load";
import TechnologiesPage from "./TechnologiesPage";

const answers = vi.fn<(path: string) => Response | Promise<Response>>();
const game: Record<string, unknown> = {
  "/api/game/technologies": backendAnswer,
  "/api/game/cities": cities,
  "/api/game/info": info,
  "/api/game/units": units,
};
const answerOf = (path: string) => Response.json(game[path]);

beforeEach(() => {
  forgetAll();
  localStorage.clear();
  answers.mockReset().mockImplementation(answerOf);
  vi.stubGlobal("fetch", async (path: string) => answers(path));
});

afterEach(() => vi.unstubAllGlobals());

async function openAt(address: string) {
  const router = createMemoryRouter([{ path: "/tech", element: <TechnologiesPage /> }], { initialEntries: [address] });
  await act(async () =>
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  return router;
}

const click = (target: Element) => act(async () => userEvent.click(target));
const type = (target: Element, text: string) => act(async () => userEvent.type(target, text));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const table = () => screen.getByRole("table", { name: "Technologies" });
const wordsOf = (element: Element) => element.textContent?.replaceAll("\u00a0", " ");
const nameIn = (name: string) => within(table()).getByRole("button", { name });
/** Every line of the table as a reader sees it: headings, and the technologies under them. */
const lines = () => within(table()).getAllByRole("row").slice(1).map(wordsOf);
const shown = () => [...table().querySelectorAll("tr:has(td)")].map((row) => row.querySelector("[data-opens]")?.textContent);
const inspector = () => within(screen.getByRole("complementary", { name: "Technology inspector" }));
const section = (title: string) => wordsOf(inspector().getByRole("heading", { name: title }).closest("section")!)?.slice(title.length);

describe("the technologies page", () => {
  it("has the Eras under each other, each with what its technologies share", async () => {
    await openAt("/tech?faction=Faction_Lantern");
    expect(lines()).toEqual([
      "Era 1 1 from 13 ScienceAdd all",
      expect.stringMatching(/^✓RopeTrade/),
      expect.stringMatching(/^Era 2 1 opens after 2 technologies · from 44 Science/),
      expect.stringMatching(/^\+Ground Lens/),
      expect.stringMatching(/^Era 3 1 opens after 3 technologies/),
      expect.stringMatching(/^\+Twin Mirror/),
      ...[4, 5, 6].map((era) => `Era ${era} 0`),
      "From quests 1",
      expect.stringMatching(/^\+Talking to Owls/),
    ]);
    expect(screen.getByText("4 of 5 technologies")).toBeInTheDocument();
  });

  it("says in the row what a technology opens and gives, and what stands in its way", async () => {
    await openAt("/tech?faction=Faction_Lantern");
    const row = (name: string) => wordsOf(nameIn(name).closest("tr")!)?.replace(/^[✓+]/, "");
    expect(row("Rope")).toBe("RopeTradeBuild Soup Kitchen · Order: Dim the Lamps · Converter: Wax Works");
    expect(row("Twin Mirror")).toBe(
      "Twin MirrorPrerequisite: RopeExclusive with Ground LensShutters" +
        "Strangers offer to carry the lamp · Choose 1 of 5 Heroes, level 2 to 4 · Gives Silver Snuffer",
    );
    expect(row("Talking to Owls")).toContain("Can be researched after the quest Afraid of the Dark · Gives (7 + 3 × Era) Dust");
    expect(within(nameIn("Ground Lens").closest("tr")!).getByRole("img", { name: "Only Lantern Guild" })).toBeInTheDocument();
  });

  it("says what an Era brings for the chosen faction", async () => {
    await openAt("/tech?faction=Faction_Reed");
    expect(wordsOf(screen.getByText("Era 3 brings").closest("details")!)).toBe("Era 3 bringsHeron · −1 Supper eaten · +2 Songs");
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Lantern Guild"));
    expect(screen.queryByText("Era 3 brings")).not.toBeInTheDocument();
  });

  it("keeps the filters in the address, and an Era that they empty as a heading", async () => {
    const router = await openAt("/tech");
    // How many technologies somebody has says something only for a faction.
    expect(screen.queryByLabelText(/^I have/)).not.toBeInTheDocument();
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Faction"), "Reed Folk"));
    expect(screen.getByLabelText(/^I have/)).toBeInTheDocument();
    expect(shown()).toEqual(["Rope", "Endless Wick"]);
    await act(async () => userEvent.selectOptions(screen.getByLabelText("Field"), "Company"));
    expect(shown()).toEqual(["Endless Wick"]);
    expect(lines()[0]).toBe("Era 1 0 from 13 Science");
    expect(router.state.location.search).toBe("?faction=Faction_Reed&field=Company");
    await click(button("Reset"));
    expect(shown()).toHaveLength(5);
  });

  it("shows what only others have when the faction has nothing like it", async () => {
    const router = await openAt("/tech?faction=Faction_Reed");
    await type(screen.getByLabelText(/^Search technologies/), "mirror");
    expect(shown()).toEqual(["Twin Mirror"]);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("mirror: not for Reed Folk, shown from all factions");
    await act(async () => userEvent.clear(screen.getByLabelText(/^Search technologies/)));
    await type(screen.getByLabelText(/^Search technologies/), "lamp");
    expect(shown()).toEqual(["Rope"]);
    await click(button("Show the 2 outside these filters"));
    expect(shown()).toEqual(["Rope", "Ground Lens", "Twin Mirror"]);
    await act(() => router.navigate(-1));
    expect(shown()).toEqual(["Rope"]);
  });

  it("says once when nothing is found, and names a part of a search that finds nothing", async () => {
    await openAt("/tech?q=mirror&field=Trade");
    expect(lines()).toEqual([]);
    expect(screen.getByText('No technology matches "mirror" with these filters.')).toBeInTheDocument();
    await click(button("Without filters"));
    expect(shown()).toEqual(["Twin Mirror"]);
    await type(screen.getByLabelText(/^Search technologies/), ", zzz");
    expect(shown()).toEqual(["Twin Mirror"]);
    expect(screen.getByText("zzz").closest("p")).toHaveTextContent("zzz: nothing found here");
  });

  it("shows only what no other faction has for who comes from its page, and all of it with one press", async () => {
    const router = await openAt("/tech?faction=Faction_Reed&own=1");
    expect(shown()).toEqual(["Endless Wick"]);
    await click(button("Remove the filter What only the Reed Folk have"));
    expect(shown()).toEqual(["Rope", "Endless Wick"]);
    expect(router.state.location.search).toBe("?faction=Faction_Reed");
  });

  it("says which answer in a quest gives a technology", async () => {
    await openAt("/tech?faction=Faction_Reed&open=Tech_Wick");
    expect(section("How to get it")).toBe("Quest: Afraid of the Dark · if you answer Light a candle · only for the Reed Folk");
  });

  it("has the panel closed until a name is pressed, and Back leads to the one before", async () => {
    const router = await openAt("/tech?faction=Faction_Lantern#era-2");
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    await click(nameIn("Twin Mirror"));
    // It leads somewhere only after a second one.
    expect(inspector().queryByRole("button", { name: "← Back" })).not.toBeInTheDocument();
    // The place stays, so Back does not move the table.
    expect(router.state.location.search + router.state.location.hash).toBe("?faction=Faction_Lantern&open=Tech_Mirror#era-2");
    expect(section("Prerequisite")).toBe("Rope · Era 1 · you start with it");
    expect(section("Exclusive with")).toMatch(/^Ground Lens · Era 2Specialize into Beacon · Lets a Spark/);
    expect(section("Gives")).toBe("Strangers offer to carry the lampChoose 1 of 5 Heroes, level 2 to 4Gives Silver Snuffer");

    await click(inspector().getByRole("button", { name: "Rope" }));
    expect(section("Build")).toBe("Soup Kitchen · 80 Labour · one in each City−1 Supper eaten+2 Songs");
    expect(section("Order")).toBe("Dim the LampsThe army waits in the dark.");
    expect(section("Converter")).toBe("Wax WorksTurns Labour into candles.");
    expect(section("Needed by")).toBe("Twin Mirror · Era 3");
    expect(section("Other ways to get it")).toContain("Trait: Born with Rope");
    await click(inspector().getByRole("button", { name: "← Back" }));
    expect(inspector().getByRole("heading", { level: 2 })).toHaveTextContent("Twin Mirror");
  });

  it("says what a unit gains by it, and leaves its name when that cannot be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementation((path) => (path === "/api/game/units" ? new Response(null, { status: 503 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Lens");
    expect(section("Specialize into")).toBe("BeaconWhat they gain could not be loaded. Try again");
    answers.mockImplementation(answerOf);
    await click(inspector().getByRole("button", { name: "Try again" }));
    expect(inspector().getByRole("heading", { name: "Specialize into" })).toHaveFocus();
    expect(section("Specialize into")).toMatch(/^Beacon from Spark · 350 Copper · 5 Lamp Oil\+31 Health/);
  });

  it("keeps the names of the buildings when what they do cannot be loaded, and says so", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    answers.mockImplementation((path) => (path === "/api/game/cities" ? new Response(null, { status: 503 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Rope");
    expect(screen.getByRole("alert")).toHaveTextContent("What the buildings do could not be loaded. Try again");
    expect(section("Build")).toBe("Soup Kitchen");
    answers.mockImplementation(answerOf);
    await click(button("Try again"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(section("Build")).toContain("+2 Songs");
  });

  it("does not ask for the units before somebody looks at a technology that has some", async () => {
    await openAt("/tech");
    expect(answers).toHaveBeenCalled();
    expect(answers).not.toHaveBeenCalledWith("/api/game/units");
  });

  it("offers a search when the technology of a link is gone", async () => {
    answers.mockImplementation((path) => (path.endsWith("/preview") ? new Response("", { status: 404 }) : answerOf(path)));
    await openAt("/tech?open=Tech_Candle");
    expect(inspector().getByText("This old address leads to nothing today. Search for the name.")).toBeInTheDocument();
    await click(inspector().getByRole("button", { name: "Close inspector" }));
    expect(document.querySelector("tbody [data-opens]")).toHaveFocus();
  });

  it("can be used while the technologies are on the way", async () => {
    let arrive = (_: Response) => {};
    answers.mockImplementation((path) => (path === "/api/game/technologies" ? new Promise((resolve) => (arrive = resolve)) : answerOf(path)));
    await openAt("/tech");
    expect(screen.getByText("Loading technologies")).toBeInTheDocument();
    await type(screen.getByLabelText(/^Search technologies/), "soup");
    await act(async () => arrive(Response.json(backendAnswer)));
    expect(screen.getByLabelText(/^Search technologies/)).toHaveFocus();
    expect(shown()).toEqual(["Rope"]);
  });
});
