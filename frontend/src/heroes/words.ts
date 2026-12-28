import type { Hero } from "@/game/heroTypes";
import { wayOf } from "@/game/sources";
import type { Active, EffectLine, Ref, Source } from "@/game/types";

/* What the rows, the inspector and the skill tree say in the same words. */

/** "7 heroes", "1 hero". */
export const counted = (amount: number, one: string, many = `${one}s`) => `${amount.toLocaleString("en")} ${amount === 1 ? one : many}`;

/** Several of a class: "Archers". */
export const plural = (name: string) => `${name}s`;

export const lineInWords = (line: EffectLine) => line.text.map((piece) => piece.text ?? "").join("").trim();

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
  for (const { way, from, name, onlyFor } of sources) {
    if (way !== "quest") continue;
    const others = onlyFor.filter((one) => one.key !== own?.key && one.key !== faction?.key);
    const whose = others.length > 0 ? ` of the ${others.map((one) => one.name).join(", ")}` : "";
    quests.set(whose, [...(quests.get(whose) ?? []), from?.name ?? name ?? "no name known"]);
  }
  return [...quests].map(([whose, names]) => `${names.length > 1 ? "Quests" : "Quest"}${whose}: ${names.join(", ")}`);
}

/** "From level 4". 0 is from the start. */
export const levelInWords = (level: number) => (level === 0 ? "From the start" : `From level ${level}`);

/** "once in a battle · up to 3 tiles away". */
export function activeInWords({ use, range, around }: Active): string {
  return `${use.charAt(0).toLowerCase()}${use.slice(1)} · ${rangeInWords(range, around)}`;
}

function rangeInWords(range: number | undefined, around: true | undefined): string {
  if (range === undefined) return "as far as its own attack";
  if (range === 0) return around ? "around the Hero, up to 1 tile away" : "where the Hero stands";
  return range === 1 ? "1 tile away" : `up to ${range} tiles away`;
}
