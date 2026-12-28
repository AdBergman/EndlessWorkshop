import type { Hero } from "@/game/heroTypes";
import { wayOf } from "@/game/sources";
import type { EffectLine, Ref, Source } from "@/game/types";

/* What the rows, the inspector and the skill tree say in the same words. */

/** "7 heroes", "1 hero". */
export const counted = (amount: number, one: string, many = `${one}s`) => `${amount.toLocaleString("en")} ${amount === 1 ? one : many}`;

/** Several of a class or a kind: "Archers". */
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
