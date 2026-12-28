import type { AllStats, AllStatsEmpire, EndGameExport, TechOrderEntry } from "@/types/endGameReport";

/** What the file of a player says. Null: it does not say, which is never the same as 0. */
export interface Report {
  version: string | null;
  writtenAt: Date | null;
  gameId: string | null;
  /** These three, and the two about winning, are words of the file, in the language of the game or of the mod. */
  difficulty: string | null;
  mapSize: string | null;
  speed: string | null;
  lastTurn: number | null;
  /** "VictoryPath". */
  wonBy: string | null;
  /** The ways to win that were switched on: "TurnLimit". */
  waysToWin: string[] | null;
  /** The number of the empire with the highest score. */
  topScore: number | null;
  /** Empty: the file has no numbers of the empires. */
  empires: Empire[];
  hasTechnologies: boolean;
  hasCities: boolean;
  /** In words: "the Cities", "2 of 302 technologies". */
  missing: string[];
  /** The whole file, to read it again after a reload. */
  raw: unknown;
  /** What the tabs that are not rebuilt yet read. It goes with the last of them. */
  forOldTabs: EndGameExport;
}

export interface Empire {
  /** The file counts them from 0, and 0 is whoever hosted the game. */
  index: number;
  factionKey: string | null;
  /** As the mod writes it: "Lastlord". */
  factionName: string | null;
  lastEra: number | null;
  /** The turn on which each Era began, by its number. 0: never. Null: not known. */
  eraTurns: (number | null)[];
  /** In the order of the game. Turn 0 is before the first one, and everything is 0 there. */
  turns: Turn[];
}

const measures = ["score", "technologies", "cities", "territories", "populations", "units"] as const;
export type Measure = (typeof measures)[number];
export type Turn = { turn: number } & Record<Measure, number | null>;

const measureNames: Record<Measure, string> = {
  score: "the scores",
  technologies: "the number of technologies",
  cities: "the number of Cities",
  territories: "the number of Territories",
  populations: "the Population",
  units: "the number of units",
};

/** What the page knows how to read. Both releases of the mod write it. */
export const knownVersion = "1.0";

export type Reading = { report: Report } | { problem: "no JSON"; browserSays: string } | { problem: "no report" };

export function readReport(text: string): Reading {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return { problem: "no JSON", browserSays: (error as Error).message };
  }
  const report = reportIn(raw);
  return report ? { report } : { problem: "no report" };
}

/** Its three parts stand alone: what is missing or has a wrong shape does not stop the others. Undefined when there is none of them. */
export function reportIn(raw: unknown): Report | undefined {
  const root = valuesOf(raw);
  const stats = valuesOf(root.allStats);
  const game = valuesOf(stats.game);
  const victory = valuesOf(stats.victory);
  const order = valuesOf(root.techOrder);
  const cities = valuesOf(root.cityBreakdown);

  const readEmpires = readAll(stats.empires, empireIn);
  const readTechnologies = readAll(order.entries, technologyIn);
  const readCities = readAll(cities.cities, (city) => (indexIn(city.empireIndex) === null ? undefined : city));
  if ([readEmpires, readTechnologies, readCities].every(({ found }) => found.length === 0)) return undefined;

  const { empires, silent } = withoutSilent(readEmpires.found.map(({ empire }) => empire));
  const hasNumbers = empires.length > 0;
  const said = {
    difficulty: wordIn(game.difficulty),
    mapSize: wordIn(game.mapSize),
    speed: wordIn(game.gameSpeed),
    lastTurn: countIn(stats.maxTurn) ?? (hasNumbers ? Math.max(...empires.map(({ turns }) => turns.at(-1)?.turn ?? 0)) || null : null),
  };
  const version = wordIn(root.version);
  const written = wordIn(root.generatedAtUtc);
  const gameId = wordIn(root.gameId);
  return {
    version,
    writtenAt: written ? dateIn(written) : null,
    gameId,
    ...said,
    wonBy: wordIn(victory.actualVictoryCondition),
    waysToWin: waysIn(victory.victoryConditionsEnabled),
    topScore: indexIn(stats.topScoreEmpire),
    empires,
    hasTechnologies: readTechnologies.found.length > 0,
    hasCities: readCities.found.length > 0,
    missing: [
      ...missingOf(readEmpires, "empires", "the numbers of the empires"),
      ...(hasNumbers
        ? [
            ...(said.difficulty ? [] : ["the difficulty"]),
            ...(said.mapSize ? [] : ["the size of the map"]),
            ...(said.speed ? [] : ["the speed"]),
            ...(said.lastTurn === null ? ["the number of turns"] : []),
            ...silent.map((measure) => measureNames[measure]),
          ]
        : []),
      ...missingOf(readTechnologies, "technologies", "the technologies"),
      ...missingOf(readCities, "Cities", "the Cities"),
    ],
    raw,
    forOldTabs: {
      meta: { version: version ?? "", generatedAtUtc: written ?? "", gameId: gameId ?? "" },
      allStats: { ...stats, empires: readEmpires.found.map(({ old }) => old), empireCount: countOfEmpires(empires) } as unknown as AllStats,
      techOrder: {
        empireCount: Math.max(countOfEmpires(empires), ...readTechnologies.found.map(({ empireIndex }) => empireIndex + 1)),
        entryCount: readTechnologies.found.length,
        entries: readTechnologies.found,
      },
      cityBreakdown: { cityCount: readCities.found.length, cities: readCities.found },
    },
  };
}

type Values = Record<string, unknown>;

const valuesOf = (value: unknown): Values =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Values) : {};

const wordIn = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value.trim() : null);

const numberIn = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

const countIn = (value: unknown): number | null => (Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null);

/** The number of an empire. A game has at most a handful, and a spoiled number must not make a table of a million rows. */
const indexIn = (value: unknown): number | null => (Number(countIn(value)) < 100 ? countIn(value) : null);

/** The mod writes more digits after the second than every browser reads. */
function dateIn(written: string): Date | null {
  const date = new Date(written.replace(/(\.\d{3})\d+/, "$1"));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "TurnLimit:True;Population:False". */
function waysIn(value: unknown): string[] | null {
  const pairs = wordIn(value)
    ?.split(";")
    .map((pair) => pair.split(":").map((word) => word.trim()));
  return pairs?.filter(([way, isOn]) => way && isOn?.toLowerCase() === "true").map(([way]) => way) ?? null;
}

interface List<T> {
  found: T[];
  /** With those that cannot be read. */
  all: number;
}

function readAll<T>(list: unknown, read: (one: Values) => T | undefined): List<T> {
  const all: unknown[] = Array.isArray(list) ? list : [];
  return { found: all.map((one) => read(valuesOf(one))).filter((one) => one !== undefined), all: all.length };
}

function missingOf({ found, all }: List<unknown>, name: string, everything: string): string[] {
  if (found.length === 0) return [everything];
  return found.length < all ? [`${all - found.length} of ${all} ${name}`] : [];
}

function empireIn(values: Values): { empire: Empire; old: AllStatsEmpire } | undefined {
  const index = indexIn(values.empireIndex);
  const { found: turns } = readAll(values.perTurn, turnIn);
  if (index === null || turns.length === 0) return undefined;
  const eraTurns: unknown[] = Array.isArray(values.firstTurnPerEra) ? values.firstTurnPerEra : [];
  return {
    empire: {
      index,
      factionKey: wordIn(values.factionKey),
      factionName: wordIn(values.factionDisplayName),
      // There is no Era 0.
      lastEra: countIn(values.finalEraIndex) || null,
      eraTurns: eraTurns.map(countIn),
      turns: turns.toSorted((one, other) => one.turn - other.turn),
    },
    old: { ...values, empireIndex: index, perTurn: (values.perTurn as unknown[]).map(valuesOf) } as unknown as AllStatsEmpire,
  };
}

function turnIn(values: Values): Turn | undefined {
  const turn = countIn(values.turn);
  if (turn === null) return undefined;
  const numbers = Object.fromEntries(measures.map((measure) => [measure, numberIn(values[measure])])) as Record<Measure, number | null>;
  return { turn, ...numbers };
}

/** The mod writes 0 for what it cannot read. What is 0 for every empire on every turn is therefore not known. */
function withoutSilent(empires: Empire[]): { empires: Empire[]; silent: Measure[] } {
  const silent = measures.filter((measure) => empires.every(({ turns }) => turns.every((turn) => !turn[measure])));
  if (empires.length === 0 || silent.length === 0) return { empires, silent: [] };
  const nothing = Object.fromEntries(silent.map((measure) => [measure, null]));
  return { empires: empires.map((empire) => ({ ...empire, turns: empire.turns.map((turn) => ({ ...turn, ...nothing })) })), silent };
}

function technologyIn(values: Values): TechOrderEntry | undefined {
  const empireIndex = indexIn(values.empireIndex);
  const turn = countIn(values.turn);
  const technologyDefinitionName = wordIn(values.technologyDefinitionName);
  if (empireIndex === null || turn === null || !technologyDefinitionName) return undefined;
  const name = wordIn(values.technologyDisplayName);
  // "%Technology_05Title" is the place of a name in the game, not a name.
  return { empireIndex, turn, technologyDefinitionName, technologyDisplayName: name?.startsWith("%") ? undefined : (name ?? undefined) };
}

const countOfEmpires = (empires: Empire[]) => Math.max(0, ...empires.map(({ index }) => index + 1));
