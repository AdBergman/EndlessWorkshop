import { theFactions } from "@/game/forWhom";
import type { Hero } from "@/game/heroTypes";
import { sentencesOf } from "@/game/sentences";
import { answerInWords, wayOf } from "@/game/sources";
import type { Active, EffectLine, Ref, Source } from "@/game/types";

/* What the rows, the inspector and the skill tree say in the same words. */

/** "7 heroes", "1 hero". */
export const counted = (amount: number, one: string, many = `${one}s`) => `${amount.toLocaleString("en")} ${amount === 1 ? one : many}`;

/** Several of a class: "Archers". */
export const plural = (name: string) => `${name}s`;

export const lineInWords = (line: EffectLine) => line.text.map((piece) => piece.text ?? "").join("").trim();

/** The abilities of a class can say the same: each condition once, and under it each line once. */
export function withoutRepeats(effects: EffectLine[]): EffectLine[] {
  const sentences = new Map<string, Map<string, EffectLine>>();
  for (const sentence of sentencesOf(effects)) {
    const condition = lineInWords(sentence[0]);
    const known = sentences.get(condition) ?? [];
    sentences.set(condition, new Map([...known, ...sentence.map((line) => [lineInWords(line), line] as const)]));
  }
  return [...sentences.values()].flatMap((lines) => [...lines.values()]);
}

/** A faction begins its game with this hero. */
export const startsWith = (hero: Hero, faction: Pick<Ref, "key"> | undefined) =>
  hero.sources.some(({ way, onlyFor }) => way === "startingArmy" && onlyFor.some((one) => one.key === faction?.key));

/**
 * How a hero comes to a faction, or without one to its own: "You start with it", "Mercenary", "Hero Draft", "Quest: A Long Way".
 */
export function waysInWords(hero: Hero, faction: Ref | undefined): string[] {
  const { sources } = hero;
  const has = (way: Source["way"]) => sources.find((source) => source.way === way);
  const [market, draft] = [has("market"), has("draw")];
  const needsPopulation = hero.drawnWithPopulation && faction && faction.key !== hero.faction?.key;
  return [
    startsWith(hero, faction ?? hero.faction) && "You start with it",
    market && wayOf(market),
    draft && wayOf(draft) + (needsPopulation && market ? " with their Population" : ""),
    ...questsInWords(hero, faction),
  ].filter((words) => typeof words === "string");
}

/** The quests of one faction together. For whom they are is said when the row does not say it already. */
function questsInWords({ sources, faction: own }: Hero, faction: Ref | undefined): string[] {
  const quests = new Map<string, string[]>();
  for (const source of sources) {
    const { from, name = from?.name ?? "no name known", onlyFor } = source;
    if (source.way !== "quest") continue;
    const others = onlyFor.filter((one) => one.key !== own?.key && one.key !== faction?.key);
    const whose = others.length > 0 ? ` of ${theFactions(others)}` : "";
    quests.set(whose, [...(quests.get(whose) ?? []), source.answer ? `${name}, ${answerInWords(source)}` : name]);
  }
  return [...quests].map(([whose, names]) => `${names.length > 1 ? "Quests" : "Quest"}${whose}: ${names.join(", ")}`);
}

/** "From level 4". 0 is from the start. */
export const levelInWords = (level: number) => (level === 0 ? "From the start" : `From level ${level}`);

/** "once in a battle · up to 3 tiles away · hits 7 tiles". */
export function activeInWords({ use, range, around, tiles }: Active): string {
  const isAroundTheHero = range === 0 && around;
  return [
    `${use.charAt(0).toLowerCase()}${use.slice(1)}`,
    isAroundTheHero ? "around the Hero, up to 1 tile away" : rangeInWords(range),
    ...(isAroundTheHero || tiles === 1 ? [] : [tiles === null ? "how many tiles it hits is not known" : `hits ${tiles} tiles`]),
  ].join(" · ");
}

function rangeInWords(range: number | undefined): string {
  if (range === undefined) return "as far as its own attack";
  if (range === 0) return "where the Hero stands";
  return range === 1 ? "1 tile away" : `up to ${range} tiles away`;
}
