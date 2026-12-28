import type { ByMapRule, Deed, MapType } from "@/game/winningTypes";
import type { GameMap } from "./gameMap";

/** The nearest whole number. How the game rounds is not known, so it never stands without "about". */
export const amountOnMap = ({ share, plus, always }: ByMapRule, { territories, empires }: GameMap): number =>
  Math.round(Math.sqrt(territories) * (share / (plus + Math.sqrt(empires)) + always));

export interface Turns {
  from: number;
  to: number;
}

/** "75 to 95", and at a speed that does not give whole turns "about 55 to 70". */
export function turnsInWords({ from, to }: Turns, factor = 1): string {
  // Without the tiny error of a product such as 100 × 1.1.
  const [first, last] = [from, to].map((turn) => Number((turn * factor).toFixed(6)));
  const isWhole = Number.isInteger(first) && Number.isInteger(last);
  // The game's own last turns are rounded up: 275 × 0.728 is 200.2, and it says 201.
  const [start, end] = [Math.ceil(first), Math.ceil(last)];
  return `${isWhole ? "" : "about "}${start}${end > start ? ` to ${end}` : ""}`;
}

/** "7 or 8" for 7.5: how the game rounds is not known. */
export const wholeTurns = (turns: number) => (Number.isInteger(turns) ? `${turns}` : `${Math.floor(turns)} or ${Math.ceil(turns)}`);

export interface TidefallTurns extends Turns {
  /** 1 for the first. */
  tidefall: number;
  isLast: boolean;
  /** The types of map with these turns. Absent: the usual ones. */
  on?: string[];
}

/** When each Tidefall comes. One that comes in other turns on some types of map is there more than once. */
export function tidefallsOf(maps: MapType[]): TidefallTurns[] {
  const known = maps.flatMap(({ name, tidefalls }) => (tidefalls ? [{ name, tidefalls }] : []));
  const usual = known[0]?.tidefalls ?? [];
  return usual.flatMap((turns, index) => {
    const others = known.filter(({ tidefalls }) => !isSame(tidefalls[index], turns));
    const different = others.filter(({ tidefalls }, at) => others.findIndex((one) => isSame(one.tidefalls[index], tidefalls[index])) === at);
    const tidefall = { tidefall: index + 1, isLast: index === usual.length - 1 };
    return [
      { ...tidefall, ...turns },
      ...different.map(({ tidefalls }) => ({
        ...tidefall,
        ...tidefalls[index],
        on: others.filter((one) => isSame(one.tidefalls[index], tidefalls[index])).map(({ name }) => name),
      })),
    ];
  });
}

const isSame = (one: Turns, other: Turns) => one.from === other.from && one.to === other.to;

/** From the earliest to the latest turn on any type of map. */
export function turnsOfTidefall(maps: MapType[], tidefall: number): Turns | undefined {
  const all = tidefallsOf(maps).filter((turns) => turns.tidefall === tidefall);
  if (all.length === 0) return undefined;
  return { from: Math.min(...all.map(({ from }) => from)), to: Math.max(...all.map(({ to }) => to)) };
}

/** In groups, by the Tidefall that they belong to. */
export const deedsByTidefall = (deeds: Deed[]) =>
  [...new Set(deeds.map(({ tidefall }) => tidefall))].map((tidefall) => ({ tidefall, deeds: deeds.filter((deed) => deed.tidefall === tidefall) }));

const ordinals = ["first", "second", "third", "fourth", "fifth", "sixth"];
export const ordinal = (number: number) => ordinals[number - 1] ?? `${number}th`;

const cardinals = ["no", "one", "two", "three", "four", "five", "six"];
export const inWords = (number: number) => cardinals[number] ?? `${number}`;

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** "+20%", "−2.8%". */
export const percent = (value: number) => `${value < 0 ? "−" : "+"}${Math.abs(value)}%`;
