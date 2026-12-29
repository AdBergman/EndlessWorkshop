import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, onAPhone, openPage, rowsOf, server, startServer, theFile, whose } from "./openReport";

const { techOrder, allStats } = inventedReport;

beforeEach(startServer);

afterEach(() => vi.unstubAllGlobals());

const ofOne = () => screen.findByRole("table", { name: "Technologies by turn" });
const ofAll = () => screen.findByRole("table", { name: "Technologies of all empires" });
const search = async (words: string) => {
  await userEvent.clear(screen.getByLabelText(/^Search by name/));
  if (words) await userEvent.type(screen.getByLabelText(/^Search by name/), words);
};
const details = () => screen.getByRole("region", { name: "Technology details" });

async function open(changes: object = {}) {
  const router = openPage("/summary?view=technologies");
  await choose(theFile(changes));
  return router;
}

describe("the technologies of one empire", () => {
  it("are first yours, by turn, in the Eras of this game, with our names and what they open", async () => {
    await open();
    expect(rowsOf(await ofOne())).toEqual([
      ["Era 1 1"],
      ["1", "RopeIn the report: Knotlore", expect.stringContaining("Soup Kitchen")],
      ["Era 2, from turn 3 1"],
      ["3", "Ground LensOnly Lantern GuildIn the report: Glasslore", expect.stringContaining("Beacon")],
      ["Not in today's game 1"],
      ["3", "Technology_Zyxmill", ""],
    ]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("3 technologies of Lantern Guild (you)");
    expect(screen.queryByRole("button", { name: "Technology_Zyxmill" })).not.toBeInTheDocument();
  });

  it("have the version that the faction has today for one that is gone by its key", async () => {
    await open();
    await ofOne();
    await whose("Reed Folk 2");
    expect(rowsOf(await ofOne()).map((cells) => cells.slice(0, 2))).toEqual([
      ["Era 1 1"],
      ["1", "RopeIn the report: Knotlore"],
      ["Era 3, from turn 4 1"],
      ["4", "Endless WickOnly Reed FolkIn the report: Lamplore"],
    ]);
  });

  it("have no Eras where the report does not say when they began", async () => {
    const [first, ...others] = allStats.empires;
    await open({ allStats: { ...allStats, empires: [{ ...first, firstTurnPerEra: [1, 1, 0, 5] }, ...others] } });
    expect(rowsOf(await ofOne())[0]).toEqual(["Research order 2"]);
  });

  it("are found by both names, and by a turn", async () => {
    await open();
    await ofOne();
    const found = async () => rowsOf(await ofOne()).filter(({ length }) => length > 1).map(([turn, name]) => `${turn} ${name.split("In the")[0]}`);
    await search("glass");
    expect(await found()).toEqual(["3 Ground LensOnly Lantern Guild"]);
    await search("ground");
    expect(await found()).toEqual(["3 Ground LensOnly Lantern Guild"]);
    await search("3");
    expect(await found()).toEqual(["3 Ground LensOnly Lantern Guild", "3 Technology_Zyxmill"]);
    await search("3 lens");
    expect(await found()).toEqual(["3 Ground LensOnly Lantern Guild"]);
    await search("7");
    expect(screen.getByText('No technology matches "7".')).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open as a plan" })).not.toBeInTheDocument();
    // It stands in the title, and can be taken off there.
    await userEvent.click(screen.getByRole("button", { name: "Remove the filter “7”" }));
    expect(await found()).toHaveLength(3);
  });

  it("open as a plan with what the search leaves, in the order of the game", async () => {
    const router = await open();
    await ofOne();
    await search("3");
    await userEvent.click(screen.getByRole("button", { name: "Open as a plan" }));
    // The other one is not in today's game: the plan names it, and does not count it.
    expect(screen.getByText("This puts your faction and these technologies into the address, which our server sees.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open 1 of these 2 as a plan" }));
    const { pathname, search: query } = router.state.location;
    expect([pathname, Object.fromEntries(new URLSearchParams(query))]).toEqual([
      "/tech",
      { faction: "Faction_Lantern", order: "Technology_Zyxmill Tech_Lens" },
    ]);
    await act(() => router.navigate(-1));
    expect(await screen.findByLabelText(/^Search by name/)).toHaveValue("3");
  });

  it("say whose faction goes into the address, and count what the plan will count", async () => {
    const into = (which: string) => `This puts ${which} faction and these technologies into the address, which our server sees.`;
    const offer = () => screen.getByRole("button", { name: /^Open .*(\d|this one) as a plan$/ }).parentElement!.textContent;
    await open();
    await ofOne();
    await userEvent.click(screen.getByRole("button", { name: "Open as a plan" }));
    // Of three one is no longer in the game.
    expect(offer()).toBe(`Open 1 of these 3 as a plan${into("your")} You start with 1 of them.`);
    // The plan shows the other one without a number: a quest gives it.
    await whose("Reed Folk 2");
    expect(offer()).toBe(`Open these 2 as a plan${into("their")} They start with 1 of them.`);
    await whose("All empires");
    expect(offer()).toBe(`Open 1 of your 3 as a plan${into("your")} You start with 1 of them.`);
    await whose("Lantern Guild (you)");
    await search("rope");
    expect(offer()).toBe(`Open this one as a plan${into("your")} You start with it.`);
  });

  it("stand there in the words of the report when ours do not come, and with ours after Try again", async () => {
    server.blocked = ["/technologies/dropped"];
    await open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Our names and the effects of the technologies could not be loaded.");
    expect(rowsOf(await ofOne())).toEqual([["Era 1 1"], ["1", "Knotlore"], ["Era 2, from turn 3 2"], ["3", "Technology_Zyxmill"], ["3", "Glasslore"]]);
    server.blocked = [];
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Rope" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("the technologies of all empires", () => {
  it("are one row each with the turn of every empire, and none is left out", async () => {
    await open();
    await ofOne();
    await whose("All empires");
    const table = await ofAll();
    expect(within(table).getAllByRole("columnheader").map((title) => title.textContent.trim())).toEqual([
      "Technology",
      "First",
      "Lantern Guild (you)",
      "Reed Folk 2",
      "Lantern Guild",
    ]);
    expect(rowsOf(table)).toEqual([
      ["In today's game 3"],
      ["RopeIn the report: Knotlore", "1", "1", "1", "2"],
      ["Ground LensOnly Lantern GuildIn the report: Glasslore", "3", "3", "–never", "–never"],
      ["Endless WickOnly Reed FolkIn the report: Lamplore", "4", "–never", "4", "–never"],
      ["Not in today's game 1"],
      ["Technology_Zyxmill", "3", "3", "–never", "–never"],
    ]);
    expect(screen.getByText("Turn of research for each empire. –: not researched")).toBeInTheDocument();
    // Nothing of one is known, and that is not the same as nothing.
    expect(screen.getByText("The report does not say what they researched: Reed Folk 1.")).toBeInTheDocument();

    await userEvent.click(within(table).getByRole("button", { name: "Reed Folk 2" }));
    expect(rowsOf(await ofAll()).slice(1, 4).map(([name]) => name.split("In")[0])).toEqual(["Rope", "Endless WickOnly Reed Folk", "Ground LensOnly Lantern Guild"]);
    await search("4");
    expect(rowsOf(await ofAll()).map(([name]) => name.split("In")[0])).toEqual(["Endless WickOnly Reed Folk"]);
    expect(within(await ofAll()).getByText("4", { selector: "mark" })).toBeInTheDocument();
  });

  it("say on a phone who had it first, and with whom", async () => {
    const [mill, rope, lens, lamp] = techOrder.entries;
    onAPhone();
    await open({ techOrder: { entries: [mill, rope, lens, lamp, { ...rope, empireIndex: 2 }, { ...lamp, empireIndex: 3 }, { ...lamp, empireIndex: 0, turn: 5 }] } });
    await ofOne();
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await whose("All empires");
    const said = rowsOf(await ofAll()).filter(({ length }) => length > 1).map((cells) => `${/^(Rope|Ground Lens|Endless Wick|Tech.*)/.exec(cells[0])![0]}: ${cells.at(-1)}`);
    expect(said).toEqual([
      "Rope: You: turn 1, among the first",
      "Ground Lens: You: turn 3, first",
      "Endless Wick: You: turn 5First: Reed Folk 2 and 1 more, turn 4",
      "Technology_Zyxmill: Lantern Guild (you): turn 3",
    ]);
  });

  it("have every turn when an empire has one twice", async () => {
    await open({ techOrder: { entries: [...techOrder.entries, { ...techOrder.entries[1], turn: 5 }] } });
    await ofOne();
    await whose("All empires");
    expect(rowsOf(await ofAll())[1]).toEqual(["RopeIn the report: Knotlore", "1", "1, 5", "1", "2"]);
  });

  it("say in an opened row who had it when, and Back closes it", async () => {
    const router = await open();
    await ofOne();
    await userEvent.click(screen.getByRole("button", { name: "Rope" }));
    const section = within(details()).getByRole("heading", { name: "In this game" }).closest("section")!;
    expect(within(section).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Lantern Guild (you)turn 1",
      "Reed Folk 2turn 1",
      "Lantern Guildturn 2",
    ]);
    expect(router.state.location.search).toBe("?view=technologies");
    await act(() => router.navigate(-1));
    expect(screen.queryByRole("region", { name: "Technology details" })).not.toBeInTheDocument();
    // The row of all empires says it already.
    await whose("All empires");
    await userEvent.click(await screen.findByRole("button", { name: "Rope" }));
    expect(within(details()).queryByRole("heading", { name: "In this game" })).not.toBeInTheDocument();
  });

  it("forget what was open and chosen when another report comes", async () => {
    await open();
    await ofOne();
    await whose("Reed Folk 2");
    await search("rope");
    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    await choose(theFile({ gameId: "Second" }));
    await screen.findByRole("heading", { name: "3 technologies of Lantern Guild (you)" });
    expect(screen.getByLabelText(/^Search by name/)).toHaveValue("");
  });

  it("have names for empires of which there are no numbers", async () => {
    await open({ allStats: undefined });
    await ofOne();
    await whose("All empires");
    expect(within(await ofAll()).getAllByRole("columnheader").map((title) => title.textContent.trim())).toEqual([
      "Technology",
      "First",
      "Empire 1 (you)",
      "Empire 3",
      "Empire 4",
    ]);
  });
});
