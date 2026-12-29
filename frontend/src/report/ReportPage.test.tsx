import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, fileWith, goTo, onAPhone, openPage, restOn, rowsOf, scoreVictory, server, startServer, theFile, whose } from "./openReport";

const { allStats } = inventedReport;

beforeEach(startServer);

afterEach(() => vi.unstubAllGlobals());

const drop = (file: File) => fireEvent.drop(window, { dataTransfer: { types: ["Files"], files: [file] } });
const overview = () => screen.findByRole("table", { name: "The empires" });

describe("the file of a player", () => {
  it("stays in the browser: no word of it is sent, kept or written into the address", async () => {
    const send = vi.spyOn(XMLHttpRequest.prototype, "open");
    const beacon = vi.fn();
    Object.assign(navigator, { sendBeacon: beacon });
    const router = openPage();
    const addresses: string[] = [];
    // Not the state of a step: that never leaves the window.
    router.subscribe(({ location }) => addresses.push(location.pathname + location.search + location.hash));
    // The browser keeps the name of a tab in its history.
    const titles = new Set<string>();
    const watcher = new MutationObserver(() => titles.add(document.title));
    watcher.observe(document.head, { childList: true, subtree: true, characterData: true });
    // The example is asked for before there is a file. From here on nothing else than without a file.
    expect(server.sent).toEqual([`/EL2_EndGame_20260221_090536.json ""`]);
    server.sent = [];
    await choose(theFile());

    // Everything on the page is pointed at, opened and changed.
    await userEvent.click(within(await overview()).getByRole("button", { name: "Reed Folk 2" }));
    const empire = within(screen.getByRole("region", { name: "Empire details" }));
    for (const link of empire.getAllByRole("link")) await restOn(link);
    fireEvent.change(empire.getByRole("slider", { name: "Turn" }), { target: { value: 3 } });
    await userEvent.click(empire.getByRole("checkbox", { name: /^Dust/ }));
    await userEvent.click(empire.getByRole("button", { name: "Show turn 2" }));
    await userEvent.click(empire.getByRole("button", { name: "I played this one" }));
    await userEvent.click(screen.getByRole("button", { name: "Territories" }));
    await restOn(within(screen.getByRole("table", { name: "The turn on which each Era began" })).getAllByRole("link", { name: /Lantern Guild/ })[0]);
    await userEvent.selectOptions(screen.getByLabelText("Lines of"), "Approval");
    fireEvent.change(screen.getAllByRole("slider", { name: "Turn" }).at(-1)!, { target: { value: 4 } });
    await userEvent.click(screen.getAllByRole("checkbox", { name: /^Lantern Guild 1/ }).at(-1)!);
    await userEvent.click(screen.getByRole("button", { name: /as a table$/ }));
    await userEvent.click(screen.getByRole("button", { name: "About this report" }));
    await userEvent.selectOptions(screen.getByLabelText("You played"), "0");
    await userEvent.selectOptions(screen.getByLabelText("You played"), "2");
    await restOn(await screen.findByRole("link", { name: "Most Applause" }));
    await goTo("Technologies");
    await userEvent.type(await screen.findByLabelText(/^Names/), "Knotlore");
    await whose("All empires");
    await whose("Reed Folk (you)");
    await userEvent.click(screen.getByRole("button", { name: "Open as a plan" }));
    await restOn(await screen.findByRole("link", { name: "Soup Kitchen" }));
    await userEvent.click(screen.getByRole("button", { name: "Rope" }));
    const panel = screen.getByRole("region", { name: "Technology details" });
    await restOn(within(panel).getByRole("link", { name: "Reed Folk" }));
    for (const link of within(panel).getAllByRole("link")) await restOn(link);
    await goTo("Cities");
    await userEvent.click(await screen.findByRole("button", { name: "Oddhaven" }));
    await userEvent.click(screen.getByRole("button", { name: /^By empire/ }));
    await userEvent.click(screen.getByRole("button", { name: "Empire" }));
    await restOn(screen.getAllByRole("link", { name: "Lantern Guild 1" })[0]);

    watcher.disconnect();
    const words = wordsIn(inventedReport);
    expect(words).toEqual(expect.arrayContaining(["Oddhaven", "TurnLimit", "Technology_Zyxmill", "Tech_Rope", "Knotlore", "EL2_Zyxgame", "Faction_Reed", "Murderous", "mine.json"]));
    // Only whole lists are asked for, whatever is in the file. The address has the tab and the order of the overview.
    const lists = ["info", "winning", "technologies", "technologies/dropped", "cities", "units"].map((list) => `/api/game/${list} ""`);
    expect(new Set(server.sent)).toEqual(new Set(lists));
    expect(new Set(addresses)).toEqual(
      new Set(["", "?sort=-territories", "?sort=-approval", ...["technologies", "cities"].map((view) => `?sort=-approval&view=${view}`)].map((query) => `/summary${query}`)),
    );
    const outside = [...server.sent, ...addresses, document.title, ...titles, ...Object.values({ ...localStorage })].join("\n").toLowerCase();
    expect(words.filter((word) => outside.includes(word.toLowerCase()))).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    // It was there before: the filters of the whole site are open.
    expect([localStorage.length, localStorage.getItem("filtersOpen")]).toEqual([1, "true"]);
    // It walks through the whole page, and rests on every link for as long as a preview needs.
  }, 30_000);

  it("has the example in its place until there is one", async () => {
    openPage();
    // Before the example is there, too.
    expect(screen.getByRole("heading", { name: "Summary of an example" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose a file" })).toBeInTheDocument();
    expect(screen.getByText(/^The file stays on your computer./)).toBeInTheDocument();
    const field = document.querySelector("input[type=file]");
    expect(rowsOf(await overview())).toHaveLength(4);
    // Nobody has opened it.
    expect(document.body).toHaveFocus();
    // A reader can be looking for a file while it comes.
    expect(document.querySelector("input[type=file]")).toBe(field);
    await userEvent.click(screen.getByRole("button", { name: "How to get a file" }));
    expect(screen.getByRole("link", { name: "End Game Report" })).toHaveAttribute("href", "/mods");
    await goTo("Cities");
    expect(await screen.findByRole("heading", { name: "Example: 2 Cities" })).toBeInTheDocument();
    await goTo("Overview");
    drop(fileWith(""));
    expect(await screen.findByRole("alert")).toHaveTextContent(/cannot be read/);
    expect(screen.getByRole("button", { name: "Choose a file" })).toHaveFocus();

    await choose(theFile());
    expect(await screen.findByRole("heading", { name: "Lantern Guild and 3 others" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Choose a file" })).not.toBeInTheDocument();
  });

  it("can be chosen, dropped anywhere, or be the example, and whoever opened it goes on at its first line", async () => {
    openPage();
    drop(theFile());
    await screen.findByRole("button", { name: "Load another file" });
    expect(screen.getByRole("heading", { name: "Lantern Guild and 3 others" })).toHaveFocus();
    expect(screen.getByText("5 turns, Murderous, Vastish map, Snailish speed")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    server.example = async () => Response.json({ ...inventedReport, gameId: "Second", allStats: { ...allStats, maxTurn: 4 } });
    await userEvent.click(screen.getByRole("button", { name: "Load the example" }));
    expect(await screen.findByText(/^4 turns, Murderous/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Summary of an example" })).toHaveFocus();
  });

  it("is chosen with the keyboard alone, also where the example does not come", async () => {
    server.example = async () => new Response(null, { status: 404 });
    openPage();
    expect(await screen.findByRole("heading", { name: "Summary" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => undefined);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Choose a file" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(click.mock.contexts[0]).toHaveAttribute("type", "file");
    click.mockRestore();
  });

  it.each([
    ["an empty one", fileWith("", "cut.json"), /^"cut.json" cannot be read. It is empty, cut off or not a report. Choose it again, or another one./],
    ["one that is cut off", fileWith(JSON.stringify(inventedReport).slice(0, 3000), "cut.json"), /^"cut.json" cannot be read./],
    ["one of something else", fileWith(`{"units":[]}`, "other.json"), /^"other.json" is not a game report. Its name begins with EL2_EndGame_.$/],
    ["one that is no object", fileWith("[1,2]", "other.json"), /^"other.json" is not a game report./],
    [
      "one that is far too big",
      Object.defineProperty(fileWith("{}", "film.json"), "size", { value: 35 * 1024 * 1024 }),
      /^"film.json" was not read: it has 35 MB, and a report has about 1 MB.$/,
    ],
  ])("says what is wrong with %s, and the open report stays", async (_, file, words) => {
    openPage();
    await choose(file);
    expect(await screen.findByRole("alert")).toHaveTextContent(words);
    expect(screen.getByRole("button", { name: "Choose a file" })).toHaveFocus();

    await choose(theFile());
    await overview();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    drop(file);
    expect(await screen.findByRole("alert")).toHaveTextContent(words);
    expect(screen.getByRole("button", { name: "Choose a file" })).toHaveFocus();
    expect(rowsOf(await overview())).toHaveLength(4);
    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("moves the keyboard in the same step in which the message or the report comes", async () => {
    openPage();
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      if (document.querySelector("[role=alert], main h1[tabindex]")) seen.push(document.activeElement!.textContent.slice(0, 20));
    });
    observer.observe(document.body, { childList: true, subtree: true });
    await choose(fileWith(""));
    await screen.findByRole("alert");
    expect(seen[0]).toBe("Choose a file");
    seen.length = 0;
    await choose(theFile());
    await overview();
    observer.disconnect();
    expect(seen.find((words) => words !== "Choose a file")).toBe("Lantern Guild and 3 ");
  });

  it("does not hide the parts that are there behind one that is not", async () => {
    const router = openPage("/summary?view=cities");
    await choose(theFile({ cityBreakdown: "nothing" }));
    expect(await screen.findByText(/^This report has no Cities. The mod leaves them out when no empire has one, or when it could not read them./)).toBeInTheDocument();
    await goTo("Overview");
    expect(rowsOf(await overview())).toHaveLength(4);

    drop(theFile({ allStats: undefined }));
    expect(await screen.findByText(/^This report has no numbers of the empires./)).toBeInTheDocument();
    expect(screen.getByText("Game of 9 July 2031")).toBeInTheDocument();
    await goTo("Cities");
    expect(await screen.findByRole("button", { name: "Oddhaven" })).toBeInTheDocument();

    drop(theFile({ techOrder: {} }));
    await screen.findByRole("button", { name: "Oddhaven" });
    await goTo("Technologies");
    expect(screen.getByText(/^This report has no technologies./)).toBeInTheDocument();
    // Back goes through the tabs, and the report stays.
    await act(() => router.navigate(-1));
    expect(await screen.findByRole("button", { name: "Oddhaven" })).toBeInTheDocument();
  });

  it("opens in another version, and says that something may be missing", async () => {
    openPage();
    await choose(theFile({ version: "1.2" }));
    expect(await screen.findByText("This report is version 1.2. This page knows 1.0, so something may be missing.")).toBeInTheDocument();
    expect(rowsOf(await overview())).toHaveLength(4);
    expect(screen.queryByText(/^Not in this report/)).not.toBeInTheDocument();
  });

  it.each([
    [{ game: { difficulty: "Murderous" } }, "Not in this report: the size of the map and the speed."],
    [{ game: null, empires: [null, ...allStats.empires.slice(1)], maxTurn: 5 }, "Not in this report: the numbers of 1 of 4 empires, the difficulty, the size of the map and the speed."],
  ])("says above every tab what is not in it", async (changes, words) => {
    openPage();
    await choose(theFile({ allStats: { ...allStats, ...changes } }));
    expect(await screen.findByText(words)).toBeInTheDocument();
    await goTo("Cities");
    expect(screen.getByText(words)).toBeInTheDocument();
  });

  it("says in one line that much is missing, and all of it in the fold", async () => {
    openPage();
    await choose(theFile({ allStats: { ...allStats, game: null }, techOrder: null, cityBreakdown: null }));
    expect(await screen.findByText("Not in this report: the difficulty, the size of the map, the speed and 2 more.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "About this report" }));
    expect(screen.getByText("the difficulty, the size of the map, the speed, the technologies, the Cities")).toBeInTheDocument();
  });
});

describe("the overview", () => {
  it("has every empire as it was on the last turn, the highest score first", async () => {
    openPage();
    await choose(theFile());
    const economy = ["3", "4", "5", "6", "2"];
    expect(rowsOf(await overview())).toEqual([
      ["Reed Folk 2", "5,000", "3", "1", "2", "7", "3", "6", ...economy, "50"],
      ["Lantern Guild (you)", "1,500", "3", "2", "4", "14", "6", "6", ...economy, "50"],
      ["Lantern Guild", "500", "2", "1", "2", "7", "3", "6", ...economy, "50"],
      ["Reed Folk 1 no City since turn 4", "100", "1", "0", "0", "0", "0", "6", ...economy, "no City"],
    ]);
    // Of the two in Era 3, the one that came there first.
    await userEvent.click(screen.getByRole("button", { name: "Era" }));
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk 2", "Lantern Guild (you)", "Lantern Guild", "Reed Folk 1 no City since turn 4"]);
    await userEvent.click(screen.getByRole("button", { name: "Era" }));
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk 1 no City since turn 4", "Lantern Guild", "Lantern Guild (you)", "Reed Folk 2"]);
  });

  it("says on which turn it was where an empire's turns stop before the game does", async () => {
    const empires = allStats.empires.map((empire) => (empire.empireIndex === 2 ? { ...empire, perTurn: empire.perTurn.slice(0, 4) } : empire));
    openPage();
    await choose(theFile({ allStats: { ...allStats, empires } }));
    const [first, second] = rowsOf(await overview());
    expect(first.slice(0, 7)).toEqual(["Reed Folk 2 numbers of turn 3", "3,000", "3", "1", "2", "7", "3"]);
    expect(second.slice(0, 2)).toEqual(["Lantern Guild (you)", "1,500"]);
  });

  it("has the rest of the numbers in the opened row on a phone", async () => {
    onAPhone();
    openPage();
    await choose(theFile());
    await overview();
    await userEvent.click(screen.getByRole("button", { name: "Reed Folk 2" }));
    const facts = within(screen.getByRole("region", { name: "Empire details" })).getAllByRole("definition");
    expect(facts.slice(0, 4).map((fact) => `${fact.previousElementSibling!.textContent} ${fact.textContent}`)).toEqual(["Territories 2", "Population 7", "Units 3", "Approval 50"]);
  });

  it("has the largest steps of the score and the turns with other Cities in the opened row, and a press on one shows that turn", async () => {
    const empires = allStats.empires.map((empire) =>
      empire.empireIndex === 1 ? { ...empire, perTurn: empire.perTurn.map((turn) => (turn.turn === 4 ? { ...turn, score: -1500 } : turn)) } : empire,
    );
    openPage();
    await choose(theFile({ allStats: { ...allStats, empires } }));
    await userEvent.click(within(await overview()).getByRole("button", { name: "Reed Folk 1" }));
    const details = within(screen.getByRole("region", { name: "Empire details" }));
    const steps = within(details.getByRole("heading", { name: "Largest steps of the score" }).closest("section")!);
    expect(steps.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Turn 5: +1,600Technologies +1",
      "Turn 4: −1,560Cities −1, Territories −2, Population −7, Units −3, Technologies +1",
      "Turn 2: +20Cities +1, Territories +2, Population +7, Units +3, Technologies +1",
      "Turn 3: +20Technologies +1",
    ]);
    const fact = (title: string) => details.getByText(title).nextElementSibling;
    expect(fact("More Cities")).toHaveTextContent("on turn 2");
    expect(fact("Fewer Cities")).toHaveTextContent("on turn 4");
    await userEvent.click(steps.getByRole("button", { name: "Show turn 2" }));
    expect(rowsOf(await overview()).find(([name]) => name === "Reed Folk 1")?.slice(1, 4)).toEqual(["40", "1", "1"]);
    expect(screen.getByText("The report holds no parts of the score, no wars, no wonders and no quests.")).toBeInTheDocument();
  });

  it("says when each Era began, and how the game ended", async () => {
    openPage();
    await choose(theFile());
    const eras = await screen.findByRole("table", { name: "The turn on which each Era began" });
    expect(rowsOf(eras)).toEqual([
      ["Reed Folk 2", "2", "4"],
      ["Lantern Guild (you)", "3", "5"],
      ["Lantern Guild", "4", "–never"],
      ["Reed Folk 1", "–never", "–never"],
    ]);
    expect(await ending()).toEqual([
      "Won by: Victory Path The report does not say which path, nor who won.",
      "Top score: Reed Folk 2",
      "Ways to win: Grottoes EmptiedMost Applause",
    ]);
    expect(screen.getByRole("link", { name: "Most Applause" })).toHaveAttribute("href", `/codex?view=winning#condition-${scoreVictory.key}`);
  });

  it("does not show a number that is not there as 0", async () => {
    const [first, ...others] = allStats.empires;
    const hollow = { ...first, finalEraIndex: null, firstTurnPerEra: null, perTurn: [{ turn: 5, score: 1500 }] };
    openPage();
    await choose(theFile({ allStats: { ...allStats, victory: null, empires: [hollow, ...others] } }));
    const [, mine] = rowsOf(await overview());
    expect(mine).toEqual(["Lantern Guild (you)", "1,500", ...Array(12).fill("Not known")]);
    expect(rowsOf(screen.getByRole("table", { name: "The turn on which each Era began" }))[1]).toEqual(["Lantern Guild (you)", "Not known", "Not known"]);
    expect(await ending()).toEqual(["Won by: Not known The report does not say who won.", "Top score: Reed Folk 2", "Ways to win: Not known"]);
  });

  it("lets a guest say whom they played, and that stays on every tab", async () => {
    openPage();
    await choose(theFile());
    await overview();
    await userEvent.click(screen.getByRole("button", { name: "About this report" }));
    await userEvent.selectOptions(screen.getByLabelText("You played"), "2");
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk (you)", "Lantern Guild 1", "Lantern Guild 2", "Reed Folk no City since turn 4"]);
    // Or in the row of that empire.
    await userEvent.click(screen.getByRole("button", { name: "Lantern Guild 1" }));
    await userEvent.click(screen.getByRole("button", { name: "I played this one" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Lantern Guild and 3 others");
    await goTo("Technologies");
    expect(await screen.findByRole("heading", { name: "3 technologies of Lantern Guild (you)" })).toBeInTheDocument();
  });

  it("does without our names when they do not come, also after the reader was on another tab", async () => {
    server.blocked = ["/info"];
    openPage();
    await choose(theFile());
    const names = ["Reedish 2", "Lanternish (you)", "Lanternish", "Reedish 1 no City since turn 4"];
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(names);
    await goTo("Cities");
    await screen.findByRole("button", { name: "Oddhaven" });
    await goTo("Overview");
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(names);
  });

  it("is still there after the reader was on another page", async () => {
    const router = openPage();
    await choose(theFile());
    await overview();
    await act(() => router.navigate("/mods"));
    expect(screen.getByText("Another page")).toBeInTheDocument();
    await act(() => router.navigate(-1));
    await waitFor(async () => expect(rowsOf(await overview())).toHaveLength(4));
  });
});

/** The facts under "How it ended", with their names. */
async function ending(): Promise<string[]> {
  const section = (await screen.findByRole("heading", { name: "How it ended" })).parentElement!;
  return within(section).getAllByRole("definition").map((fact) => `${fact.previousElementSibling!.textContent}: ${fact.textContent}`);
}

/** Everything that a file says, whole and word by word, and its own name. Not those of three letters: "Fast" can stand in any address, "Oddhaven" cannot. */
function wordsIn(file: unknown): string[] {
  const words = new Set(["mine.json"]);
  const collect = (value: unknown) => {
    if (typeof value === "string") [value, ...value.split(/[\s:;]+/)].forEach((word) => words.add(word));
    else if (typeof value === "object" && value !== null) Object.values(value).forEach(collect);
  };
  collect(file);
  return [...words].filter((word) => word.length > 3);
}
