import type { Item, LootPlace } from "@/game/equipmentTypes";
import { isFor } from "@/game/isFor";
import { answerInWords, wayOf } from "@/game/sources";
import type { Ref, Source } from "@/game/types";
import { oneOf } from "./itemWords";

/** "Quest of the Last Lords: The Long Way, if you answer Trust": the thing stands between the words. */
export interface Place {
  before?: string;
  thing?: Ref;
  after?: string;
}

/** Where an item can come from, each in a few words. */
export const whereInWords = (item: Item, places: LootPlace[], faction: Ref | undefined): string[] =>
  placesOf(item, places, faction).map(inWords);

const inWords = ({ before = "", thing, after = "" }: Place) => `${before}${thing?.name ?? ""}${after}`;

/** The same with the things to follow: where many are found first, then what gives this one. */
export function placesOf({ loot, sources }: Item, places: LootPlace[], faction: Ref | undefined): Place[] {
  const own = loot.map((place) => places[place]);
  const some = (where: LootPlace["where"]) => own.filter((place) => place.where === where);
  const levels = some("fortress").flatMap(({ dangerLevel }) => dangerLevel ?? []).sort();
  const forUs = sources.filter((source) => isFor(source, faction));
  const from = (way: Source["way"]) => forUs.filter((source) => source.way === way);
  const [heroes, skills] = [from("heroGear"), from("heroSkill")];
  const all: Place[] = [
    ...some("curiosity").map(({ names }) => ({ before: `Curiosity ${names.join(", ")}` })),
    ...some("questCuriosity").map(({ names }) => ({ before: `Curiosity of a quest: ${names.join(", ")}` })),
    ...(some("fortress").length > 0 ? [{ before: `Fortress${levels.length > 0 ? `, danger ${oneOf(levels.map(String))}` : ""}` }] : []),
    ...(some("battle").length > 0 ? [{ before: "After battles" }] : []),
    ...forUs
      .filter(({ way }) => way !== "heroGear" && way !== "heroSkill" && way !== "worldHero")
      .toSorted((a, b) => Number(!!a.oneOfSeveral) - Number(!!b.oneOfSeveral))
      .map((source) => sourceInRow(source, faction)),
    ...(heroes.length > 1 ? [{ before: `${heroes.length} heroes come with it` }] : heroes.map((hero) => ({ ...named(hero), after: " comes with it" }))),
    ...worldHeroesOf(forUs).map((source) => sourceInRow(source, faction)),
    ...(skills.length > 1 ? [{ before: `${skills.length} hero skills can give it` }] : skills.map((skill) => sourceInRow(skill, faction))),
  ];
  // Some quests stand twice in the game's file, one for each story of a faction.
  return [...new Map(all.map((place) => [inWords(place), place])).values()];
}

/** A row has no room for more. */
export const mostInRow = 3;

/** Whether the row says all that is known: everything in it can be followed, and nothing stands together under a number. */
export function isAllInRow(item: Item, places: LootPlace[], faction: Ref | undefined): boolean {
  const inRow = placesOf(item, places, faction);
  return (
    inRow.length <= mostInRow &&
    inRow.every(({ thing }) => thing) &&
    item.sources.every((source) => isFor(source, faction) && !source.era && !source.sometimes && source.onlyFor.length <= 1)
  );
}

/** Those who come with the item say so already. */
export const worldHeroesOf = (sources: Source[]) =>
  sources.filter(({ way, from }) => way === "worldHero" && !sources.some((other) => other.way === "heroGear" && other.from?.key === from?.key));

const named = ({ from, name }: Source): Place => (from ? { thing: from } : { before: name });

/**
 * "Quest: The Long Way, can give it, if you answer Trust", and without a chosen faction "Quest of the Last Lords: The Long Way". What gives one
 * of several things is no sure way, and says so: "One of 38 from the quest The Long Way".
 */
function sourceInRow(source: Source, faction: Ref | undefined): Place {
  const [owner, ...others] = source.onlyFor;
  const whose = owner && others.length === 0 && !faction && owner.name;
  const { before = "", thing } = named(source);
  const answer = source.answer ? `, ${answerInWords(source)}` : "";
  if (source.oneOf) {
    return { before: `One of ${source.oneOf} from the ${wayOf(source).toLowerCase()} ${before}`, thing, after: `${whose ? ` (${whose})` : ""}${answer}` };
  }
  return {
    before: `${wayOf(source)}${whose ? ` of the ${whose}` : ""}${thing || before ? ": " : ""}${before}`,
    thing,
    after: `${source.oneOfSeveral ? ", can give it" : ""}${answer}`,
  };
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
