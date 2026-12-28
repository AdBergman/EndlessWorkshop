import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { inventedReport } from "./inventedReport";
import { choose, fileWith, goTo, onAPhone, openPage, restOn, rowsOf, scoreVictory, server, startServer, theFile } from "./openReport";

const { allStats } = inventedReport;

beforeEach(startServer);

afterEach(() => vi.unstubAllGlobals());

const drop = (file: File) => fireEvent.drop(window, { dataTransfer: { types: ["Files"], files: [file] } });
const overview = () => screen.findByRole("table", { name: "The empires at the end" });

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
    await choose(theFile());

    // Everything on the page is pointed at, opened and changed.
    await restOn(within(await overview()).getAllByRole("link", { name: /Reed Folk/ })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Territories" }));
    await userEvent.click(screen.getByRole("button", { name: "About this report" }));
    await userEvent.selectOptions(screen.getByLabelText("You played"), "2");
    await restOn(await screen.findByRole("link", { name: "Most Applause" }));
    await goTo("Technologies");
    await userEvent.type(await screen.findByLabelText(/^Names/), "Knotlore");
    await userEvent.selectOptions(screen.getByLabelText("Whose technologies"), "All empires");
    await userEvent.selectOptions(screen.getByLabelText("Whose technologies"), "Reed Folk (you)");
    await restOn(await screen.findByRole("link", { name: "Soup Kitchen" }));
    await userEvent.click(screen.getByRole("button", { name: "Rope" }));
    const panel = screen.getByRole("region", { name: "Technology details" });
    await restOn(within(panel).getByRole("link", { name: "Reed Folk" }));
    for (const link of within(panel).getAllByRole("link")) await restOn(link);
    await goTo("Over time");
    for (const [show, line] of [["Approval", "Reed Folk (you)"], ["Economy: Lantern Guild 1", "Dust"]]) {
      await userEvent.selectOptions(screen.getByLabelText("Show"), show);
      fireEvent.change(screen.getByRole("slider", { name: "Turn" }), { target: { value: 3 } });
      await userEvent.click(screen.getByRole("checkbox", { name: (name) => name.startsWith(line) }));
      await userEvent.click(screen.getByText("As a table"));
    }
    await goTo("Cities");
    await userEvent.click(await screen.findByRole("button", { name: "Oddhaven" }));
    await userEvent.click(screen.getByRole("button", { name: "By empire" }));
    await userEvent.click(screen.getByRole("button", { name: "Empire" }));
    await restOn(screen.getAllByRole("link", { name: "Lantern Guild 1" })[0]);

    watcher.disconnect();
    const words = wordsIn(inventedReport);
    expect(words).toEqual(expect.arrayContaining(["Oddhaven", "TurnLimit", "Technology_Zyxmill", "Tech_Rope", "Knotlore", "EL2_Zyxgame", "Faction_Reed", "Murderous", "mine.json"]));
    // Only whole lists are asked for, whatever is in the file. The address has the tab and the order of the overview.
    const lists = ["info", "winning", "technologies", "technologies/dropped", "cities", "units"].map((list) => `/api/game/${list} ""`);
    expect(new Set(server.sent)).toEqual(new Set(lists));
    expect(new Set(addresses)).toEqual(
      new Set(["", "?sort=-territories", ...["technologies", "over-time", "cities"].map((view) => `?sort=-territories&view=${view}`)].map((query) => `/summary${query}`)),
    );
    const outside = [...server.sent, ...addresses, document.title, ...titles, ...Object.values({ ...localStorage })].join("\n").toLowerCase();
    expect(words.filter((word) => outside.includes(word.toLowerCase()))).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(localStorage).toHaveLength(0);
    // It walks through the whole page, and rests on every link for as long as a preview needs.
  }, 30_000);

  it("can be chosen, dropped anywhere, or be the example, and whoever opened it goes on at its first line", async () => {
    openPage();
    expect(screen.getByText("The file stays on your computer.")).toBeInTheDocument();
    drop(theFile());
    await overview();
    expect(screen.getByText(/5 turns · Murderous · Vastish map · Snailish speed/)).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Load another file" }));
    server.example = async () => Response.json({ ...inventedReport, gameId: "Second", allStats: { ...allStats, maxTurn: 4 } });
    await userEvent.click(screen.getByRole("button", { name: "Load the example" }));
    expect(await screen.findByText(/4 turns · Murderous/)).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Choose a file" })).not.toBeInTheDocument();
  });

  it("is chosen with the keyboard alone", async () => {
    openPage();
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
    expect(screen.getByText(/5 turns · Murderous/)).toHaveFocus();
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
      if (document.querySelector("[role=alert], main p[tabindex]")) seen.push(document.activeElement!.textContent.slice(0, 20));
    });
    observer.observe(document.body, { childList: true, subtree: true });
    await choose(fileWith(""));
    await screen.findByRole("alert");
    expect(seen[0]).toBe("Choose a file");
    seen.length = 0;
    await choose(theFile());
    await overview();
    observer.disconnect();
    expect(seen.find((words) => words !== "Choose a file")).toBe("Lantern Guild (you) ");
  });

  it("does not hide the parts that are there behind one that is not", async () => {
    const router = openPage("/summary?view=cities");
    await choose(theFile({ cityBreakdown: "nothing" }));
    expect(await screen.findByText(/^This report has no Cities. The mod leaves them out when no empire has one, or when it could not read them./)).toBeInTheDocument();
    await goTo("Overview");
    expect(rowsOf(await overview())).toHaveLength(4);

    drop(theFile({ allStats: undefined }));
    expect(await screen.findByText(/^This report has no numbers of the empires./)).toBeInTheDocument();
    expect(screen.getByText(/^· Game of 9 July 2031$/)).toBeInTheDocument();
    await goTo("Over time");
    expect(screen.getByText(/^This report has no numbers of the empires./)).toBeInTheDocument();
    await goTo("Cities");
    expect(await screen.findByRole("button", { name: "Oddhaven" })).toBeInTheDocument();

    drop(theFile({ techOrder: {} }));
    await screen.findByText(/5 turns · Murderous/);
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
    expect(rowsOf(await overview())).toEqual([
      ["Reed Folk 2", "5,000 Top score", "3 since turn 4", "6", "1", "2", "7", "3"],
      ["Lantern Guild (you)", "1,500", "3 since turn 5", "6", "2", "4", "14", "6"],
      ["Lantern Guild", "500", "2 since turn 4", "6", "1", "2", "7", "3"],
      ["Reed Folk 1", "100", "1 since turn 1", "6", "0 none since turn 4", "0", "0", "0"],
    ]);
    expect(within(await overview()).getByRole("link", { name: "Reed Folk 2" })).toHaveAttribute("href", "/factions/Faction_Reed");
    // Of the two in Era 3, the one that came there first.
    await userEvent.click(screen.getByRole("button", { name: "Era" }));
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk 2", "Lantern Guild (you)", "Lantern Guild", "Reed Folk 1"]);
    await userEvent.click(screen.getByRole("button", { name: "Era" }));
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk 1", "Lantern Guild", "Lantern Guild (you)", "Reed Folk 2"]);
  });

  it("says on which turn it was where an empire's turns stop before the game does", async () => {
    const empires = allStats.empires.map((empire) => (empire.empireIndex === 2 ? { ...empire, perTurn: empire.perTurn.slice(0, 4) } : empire));
    openPage();
    await choose(theFile({ allStats: { ...allStats, empires } }));
    const on = "on\u00a0turn\u00a03";
    expect(rowsOf(await overview()).slice(0, 2)).toEqual([
      ["Reed Folk 2", `3,000 Top score${on}`, "3 since turn 4", `4 ${on}`, `1 ${on}`, `2 ${on}`, `7 ${on}`, `3 ${on}`],
      ["Lantern Guild (you)", "1,500", "3 since turn 5", "6", "2", "4", "14", "6"],
    ]);
  });

  it("says that on a phone, too", async () => {
    onAPhone();
    const empires = allStats.empires.map((empire) => (empire.empireIndex === 2 ? { ...empire, perTurn: empire.perTurn.slice(0, 4) } : empire));
    openPage();
    await choose(theFile({ allStats: { ...allStats, empires } }));
    const [first, second] = rowsOf(await overview());
    expect(first.at(-1)).toBe("Technologies 4 · Territories 2 · Population 7 · Units 3 · on turn 3".replaceAll(" ", "\u00a0").replaceAll("·\u00a0", "· "));
    expect(second.at(-1)).toMatch(/Units\u00a06$/);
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
    expect(await screen.findByText(/^Won by: Victory Path/)).toHaveTextContent("The report does not say which path, nor who won.");
    expect(screen.getByText(/^Ways to win in this game:/)).toHaveTextContent("Grottoes Emptied, Most Applause");
    expect(screen.getByRole("link", { name: "Most Applause" })).toHaveAttribute("href", `/codex?view=winning#condition-${scoreVictory.key}`);
  });

  it("does not show a number that is not there as 0", async () => {
    const [first, ...others] = allStats.empires;
    const hollow = { ...first, finalEraIndex: null, firstTurnPerEra: null, perTurn: [{ turn: 5, score: 1500 }] };
    openPage();
    await choose(theFile({ allStats: { ...allStats, victory: null, empires: [hollow, ...others] } }));
    const [, mine] = rowsOf(await overview());
    expect(mine).toEqual(["Lantern Guild (you)", "1,500", ...Array(6).fill("Not known")]);
    expect(rowsOf(screen.getByRole("table", { name: "The turn on which each Era began" }))[1]).toEqual(["Lantern Guild (you)", "Not known", "Not known"]);
    expect(await screen.findByText(/^Won by:/)).toHaveTextContent("Won by: Not known. The report does not say who won.");
    expect(screen.getByText("Ways to win in this game:", { exact: false })).toHaveTextContent("Not known");
  });

  it("lets a guest say whom they played, and that stays on every tab", async () => {
    openPage();
    await choose(theFile());
    await overview();
    await userEvent.click(screen.getByRole("button", { name: "About this report" }));
    await userEvent.selectOptions(screen.getByLabelText("You played"), "2");
    expect(rowsOf(await overview()).map(([name]) => name)).toEqual(["Reed Folk (you)", "Lantern Guild 1", "Lantern Guild 2", "Reed Folk"]);
    await goTo("Cities");
    expect(screen.getByText(/5 turns · Murderous/)).toHaveTextContent("Reed Folk (you) · 5 turns");
  });

  it("does without our names when they do not come, also after the reader was on another tab", async () => {
    server.blocked = ["/info"];
    openPage();
    await choose(theFile());
    const names = ["Reedish 2", "Lanternish (you)", "Lanternish", "Reedish 1"];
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
