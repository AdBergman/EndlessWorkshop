import type { Item, LootPlace } from "@/game/equipmentTypes";
import { isFor } from "@/game/isFor";
import { answerInWords, wayOf } from "@/game/sources";
import type { Ref, Source } from "@/game/types";
import { oneOf } from "./itemWords";

/** Where an item can come from, each in a few words: where many are found first, then what gives this one. */
export function whereInWords({ loot, sources }: Item, places: LootPlace[], faction: Ref | undefined): string[] {
  const own = loot.map((place) => places[place]);
  const some = (where: LootPlace["where"]) => own.filter((place) => place.where === where);
  const levels = some("fortress").flatMap(({ dangerLevel }) => dangerLevel ?? []).sort();
  const forUs = sources.filter((source) => isFor(source, faction));
  const from = (way: Source["way"]) => forUs.filter((source) => source.way === way);
  const [heroes, skills] = [from("heroGear"), from("heroSkill")];
  const all = [
    ...some("curiosity").map(({ names }) => `Curiosity ${names.join(", ")}`),
    ...some("questCuriosity").map(({ names }) => `Curiosity of a quest: ${names.join(", ")}`),
    ...(some("fortress").length > 0 ? [`Fortress${levels.length > 0 ? `, danger ${oneOf(levels.map(String))}` : ""}`] : []),
    ...(some("battle").length > 0 ? ["After battles"] : []),
    ...forUs
      .filter(({ way }) => way !== "heroGear" && way !== "heroSkill" && way !== "worldHero")
      .toSorted((a, b) => Number(!!a.oneOfSeveral) - Number(!!b.oneOfSeveral))
      .map((source) => sourceInRow(source, faction)),
    ...(heroes.length > 1 ? [`${heroes.length} heroes come with it`] : heroes.map((hero) => `${nameOf(hero)} comes with it`)),
    ...worldHeroesOf(forUs).map((source) => sourceInRow(source, faction)),
    ...(skills.length > 1 ? [`${skills.length} hero skills can give it`] : skills.map((skill) => sourceInRow(skill, faction))),
  ];
  // Some quests stand twice in the game's file, one for each story of a faction.
  return [...new Set(all)];
}

/** Those who come with the item say so already. */
export const worldHeroesOf = (sources: Source[]) =>
  sources.filter(({ way, from }) => way === "worldHero" && !sources.some((other) => other.way === "heroGear" && other.from?.key === from?.key));

const nameOf = ({ from, name }: Source) => from?.name ?? name;

/**
 * "Quest: The Long Way, if you answer Trust", and without a chosen faction "Quest of the Last Lords: The Long Way". What gives one of several
 * things is no sure way, and says so: "One of 38 from the quest The Long Way".
 */
function sourceInRow(source: Source, faction: Ref | undefined): string {
  const [owner, ...others] = source.onlyFor;
  const whose = owner && others.length === 0 && !faction && owner.name;
  const name = nameOf(source);
  const answer = source.answer ? `, ${answerInWords(source)}` : "";
  if (source.oneOf) return `One of ${source.oneOf} from the ${wayOf(source).toLowerCase()} ${name}${whose ? ` (${whose})` : ""}${answer}`;
  return `${wayOf(source)}${whose ? ` of the ${whose}` : ""}${name ? `: ${name}` : ""}${answer}${source.oneOfSeveral ? ", can give it" : ""}`;
}

export interface Battle {
  against: Ref[];
  names: string[];
  /** So many items can come from it. */
  items: number;
}

/** The battles after which an item can be found. Those that leave exactly the same items are one. */
export function battlesOf({ loot }: Item, places: LootPlace[], items: Item[]): Battle[] {
  const battles = new Map<string, Battle>();
  for (const place of loot.filter((one) => places[one].where === "battle")) {
    const left = items.filter((item) => item.loot.includes(place)).map(({ ref }) => ref.key);
    const known = battles.get(left.join()) ?? { against: [], names: [], items: left.length };
    battles.set(left.join(), {
      ...known,
      against: [...known.against, ...places[place].against],
      names: [...known.names, ...places[place].names],
    });
  }
  return [...battles.values()];
}
