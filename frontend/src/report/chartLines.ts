import { factionColor, looksAlike } from "@/game/factionColor";
import { nameOfYield } from "@/game/helpsWith";
import type { YieldKind } from "@/game/types";
import { numberInWords } from "@/game/words";
import type { ChartLine } from "@/parts/LineChart";
import { inWords, type EmpireName } from "./empires";
import type { Empire, Measure, Turn } from "./readReport";

export const titles: Record<Measure, string> = {
  score: "Score",
  food: "Food",
  industry: "Industry",
  dust: "Dust",
  science: "Science",
  influence: "Influence",
  approval: "Approval",
  populations: "Population",
  technologies: "Technologies",
  units: "Units",
  cities: "Cities",
  territories: "Territories",
};

const economy = ["food", "industry", "dust", "science", "influence"] satisfies (Measure & YieldKind)[];

/** Close to those of the game's signs. They were checked together on the ground of the page, also for readers who confuse red and green. */
const yieldColors: Record<(typeof economy)[number], string> = {
  food: "#51b573",
  industry: "#9a5144",
  dust: "#b18302",
  science: "#3a66ba",
  influence: "#a97fea",
};

/** The second is for the second line of one colour, or of one that some readers take for the same. */
const dashes = [undefined, "8 6", "1 6", "10 5 1 5"];

/** Without a City there is nobody to approve. The file says 100 then. */
export const isWithoutCity = (turn: Turn | undefined, measure: Measure) => measure === "approval" && turn?.cities === 0;

/** From turn 1. The file begins with a turn 0, before the game, on which everything is 0. */
const pointsOf = ({ turns }: Empire, measure: Measure): ChartLine["points"] =>
  turns.filter(({ turn }) => turn > 0).map((turn) => ({ x: turn.turn, y: isWithoutCity(turn, measure) ? null : turn[measure] }));

/** One line for each empire, you first, in the colour that its faction has everywhere. */
export function linesOfAll(empires: Empire[], order: [number, EmpireName][], measure: Measure): ChartLine[] {
  const lines: ChartLine[] = [];
  for (const [index, name] of order) {
    const empire = empires.find((one) => one.index === index);
    if (!empire) continue;
    const color = factionColor(name.faction);
    const taken = lines.filter((line) => looksAlike(line.color, color)).map(({ dash }) => dash);
    const free = dashes.findIndex((dash) => !taken.includes(dash));
    const dash = dashes[free < 0 ? taken.length % dashes.length : free];
    lines.push({ id: `${index}`, name: inWords(name), color, dash, isThick: name.isYou, points: pointsOf(empire, measure) });
  }
  return lines;
}

/** One line for each of the five things that the Cities of an empire bring in. */
export const linesOfEconomy = (empire: Empire): ChartLine[] =>
  economy.map((kind) => ({ id: kind, name: nameOfYield(kind), color: yieldColors[kind], points: pointsOf(empire, kind) }));

/** Who has the most on the last turn, since when, and who had it before. Undefined when nobody has more than the others. */
export function leadOf(lines: ChartLine[]): { name: string; since: number; before?: string } | undefined {
  const values = new Map<number, { name: string; y: number }[]>();
  for (const { name, points } of lines) {
    for (const { x, y } of points) {
      if (y !== null) values.set(x, [...(values.get(x) ?? []), { name, y }]);
    }
  }
  const firstOn = (turn: number) => {
    const [first, second] = (values.get(turn) ?? []).toSorted((one, other) => other.y - one.y);
    return first && first.y !== second?.y ? first.name : undefined;
  };
  const turns = [...values.keys()].sort((one, other) => one - other);
  const name = turns.length > 0 ? firstOn(turns.at(-1)!) : undefined;
  if (!name) return undefined;
  const last = turns.findLastIndex((turn) => firstOn(turn) !== name);
  return { name, since: turns[last + 1], before: last < 0 ? undefined : firstOn(turns[last]) };
}

export const isSilent = ({ points }: ChartLine) => points.every(({ y }) => y === null);

export function valueInWords({ points }: ChartLine, turn: number): string {
  const value = points.find(({ x }) => x === turn)?.y ?? null;
  // Plus 0, or -0.3 would become "-0".
  return value === null ? "not known" : numberInWords(Math.round(value) + 0);
}
