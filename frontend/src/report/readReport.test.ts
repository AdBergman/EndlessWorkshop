import { info } from "@/game/answers/info";
import { beginOfEra, inWords, nameEmpires, withoutCitySince } from "./empires";
import { inventedReport } from "./inventedReport";
import { readReport, type Empire, type Measure, type Report } from "./readReport";

const { allStats, techOrder, cityBreakdown } = inventedReport;

function read(file: unknown): Report {
  const reading = readReport(JSON.stringify(file));
  if (!("report" in reading)) throw new Error(reading.problem);
  return reading.report;
}

const atTheEnd = ({ turns }: Empire, measure: Measure) => turns.at(-1)?.[measure] ?? null;

const namesIn = (report: Report, you = 0, factions = info.majorFactions) => [...nameEmpires(report, factions, you).values()].map(inWords);

describe("reading the file of a game", () => {
  it("reads what a whole one says", () => {
    const report = read(inventedReport);
    expect(report).toMatchObject({
      version: "1.0",
      writtenAt: new Date("2031-07-09T10:11:12.123Z"),
      gameId: "EL2_Zyxgame",
      difficulty: "Murderous",
      lastTurn: 5,
      wonBy: "VictoryPath",
      waysToWin: ["GrottoesEmptied", "TurnLimit"],
      topScore: 2,
      missing: [],
    });
    expect(report.empires.map((empire) => atTheEnd(empire, "score"))).toEqual([1500, 100, 5000, 500]);
  });

  it.each([
    ["", "an empty one"],
    [JSON.stringify(inventedReport).slice(0, 4000), "one that is cut off"],
    ["Dear diary", "words"],
  ])("says of what is no JSON what the browser says of it", (text) => {
    expect(readReport(text)).toEqual({ problem: "no JSON", browserSays: expect.stringMatching(/JSON/) });
  });

  it.each([[{ units: [1, 2] }], [[inventedReport]], [null], [7], ["words"], [{ ...inventedReport, allStats: 3, techOrder: [], cityBreakdown: { cities: {} } }]])(
    "knows what is no report: %j",
    (file) => {
      expect(readReport(JSON.stringify(file))).toEqual({ problem: "no report" });
    },
  );

  it.each([
    ["allStats", undefined, "the numbers of the empires"],
    ["allStats", { ...allStats, empires: { 0: allStats.empires[0] } }, "the numbers of the empires"],
    ["allStats", { ...allStats, empires: allStats.empires.map((empire) => ({ ...empire, perTurn: "none" })) }, "the numbers of the empires"],
    ["techOrder", undefined, "the technologies"],
    ["techOrder", { entries: "Knotlore" }, "the technologies"],
    ["cityBreakdown", undefined, "the Cities"],
    ["cityBreakdown", { cityCount: 0, cities: [] }, "the Cities"],
    ["cityBreakdown", [null, 3], "the Cities"],
  ])("keeps the other parts when one is missing or has a wrong shape: %s %j", (part, value, missing) => {
    const report = read({ ...inventedReport, [part]: value });
    expect(report.missing).toEqual([missing]);
    expect([report.empires.length > 0, report.researched.length > 0, report.cities.length > 0]).toEqual([
      part !== "allStats",
      part !== "techOrder",
      part !== "cityBreakdown",
    ]);
  });

  it("leaves out single things that cannot be read, and says how many", () => {
    const report = read({
      ...inventedReport,
      allStats: { ...allStats, game: null, empires: [...allStats.empires, null, { ...allStats.empires[0], empireIndex: 1e9 }] },
      techOrder: { entries: [...techOrder.entries, { ...techOrder.entries[0], turn: "3" }] },
      cityBreakdown: { cities: [...cityBreakdown.cities, "Oddhaven"] },
    });
    expect(report.missing).toEqual(["the numbers of 2 of 6 empires", "the difficulty", "the size of the map", "the speed", "1 of 7 technologies", "1 of 3 Cities"]);
    expect(report.empires).toHaveLength(4);
  });

  it("does not take the 0 that the mod writes for what it could not read as a number", () => {
    const empires = allStats.empires.map((empire) => ({ ...empire, perTurn: empire.perTurn.map((turn) => ({ ...turn, units: 0 })) }));
    const report = read({ ...inventedReport, allStats: { ...allStats, empires } });
    expect(report.empires.map((empire) => atTheEnd(empire, "units"))).toEqual([null, null, null, null]);
    expect(report.missing).toEqual(["the number of units"]);
    // One that lost everything has none, and that is known.
    expect(atTheEnd(read(inventedReport).empires[1], "units")).toBe(0);
  });

  it("does not believe that somebody has less than no City, but that they have debts", () => {
    const [first, ...others] = allStats.empires;
    const below = { ...first, perTurn: first.perTurn.map((turn) => ({ ...turn, cities: -1, units: -2, dust: -3 })) };
    const [empire] = read({ ...inventedReport, allStats: { ...allStats, empires: [below, ...others] } }).empires;
    expect([atTheEnd(empire, "cities"), atTheEnd(empire, "units"), atTheEnd(empire, "dust")]).toEqual([null, null, -3]);
  });

  it("does not make a 0 of a number that is not there", () => {
    const [first, ...others] = allStats.empires;
    const without = { ...first, finalEraIndex: 0, firstTurnPerEra: undefined, perTurn: first.perTurn.map(({ turn, score }) => ({ turn, score })) };
    const [empire] = read({ ...inventedReport, allStats: { ...allStats, empires: [without, ...others] } }).empires;
    expect([atTheEnd(empire, "cities"), atTheEnd(empire, "score"), empire.lastEra, beginOfEra(empire, 2)]).toEqual([null, 1500, null, null]);
    expect(withoutCitySince(empire)).toBeUndefined();
  });
});

describe("the empires of a game", () => {
  it("have our names, and a number where several beside yours play the same faction", () => {
    const report = read(inventedReport);
    expect(namesIn(report)).toEqual(["Lantern Guild (you)", "Reed Folk 1", "Reed Folk 2", "Lantern Guild"]);
    expect(namesIn(report, 2)).toEqual(["Lantern Guild 1", "Reed Folk", "Reed Folk (you)", "Lantern Guild 2"]);
    expect(namesIn(report, 7)).toEqual(["Lantern Guild 1", "Reed Folk 1", "Reed Folk 2", "Lantern Guild 2"]);
  });

  it("have the name of the report when the game has no such faction, and then its key", () => {
    const [first, ...others] = allStats.empires;
    const report = read({ ...inventedReport, allStats: { ...allStats, empires: [{ ...first, factionDisplayName: " " }, ...others] } });
    expect(namesIn(report, 0, [])).toEqual(["Faction_Lantern (you)", "Reedish 1", "Reedish 2", "Lanternish"]);
  });

  it("have it too when the file has nothing else of them", () => {
    const [one, two, three, four] = allStats.empires;
    const report = read({ ...inventedReport, allStats: { ...allStats, empires: [one, two, { ...three, perTurn: undefined }, four] } });
    expect(report.empires.map(({ index }) => index)).toEqual([0, 1, 3]);
    expect(report.missing).toEqual(["the numbers of 1 of 4 empires"]);
    expect(namesIn(report)).toEqual(["Lantern Guild (you)", "Reed Folk 1", "Reed Folk 2", "Lantern Guild"]);
  });

  it("say since which turn they have no City, counted as the report counts them", () => {
    const { empires } = read(inventedReport);
    // It had one on the turns 2 and 3. Nobody has one on turn 0, before the game.
    expect(empires.map(withoutCitySince)).toEqual([undefined, 4, undefined, undefined]);
    const never = { ...empires[1], turns: empires[1].turns.map((turn) => ({ ...turn, cities: 0 })) };
    expect(withoutCitySince(never)).toBeUndefined();
  });

  it("say on which turn an Era began, and that it never did", () => {
    const { empires } = read(inventedReport);
    expect(empires.map((empire) => [1, 2, 3, 4].map((era) => beginOfEra(empire, era)))).toEqual([
      [1, 3, 5, null],
      [1, 0, 0, null],
      [1, 2, 4, null],
      [1, 4, 0, null],
    ]);
    // It was in that Era, so "never" would be wrong.
    expect(beginOfEra({ ...empires[1], lastEra: 2 }, 2)).toBeNull();
  });
});
