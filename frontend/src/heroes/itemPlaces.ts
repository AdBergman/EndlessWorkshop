import type { Item, LootPlace } from "@/game/equipmentTypes";
import { isFor } from "@/game/isFor";
import { answerInWords, wayOf } from "@/game/sources";
import type { Ref, Source } from "@/game/types";
import { oneOf } from "./itemWords";

/** "Quest of the Last Lords: The Long Way, if you choose Trust": the thing stands between the words. */
export interface Place {
  before?: string;
  thing?: Ref;
  after?: string;
  /** For a row that has no room for all of it. */
  short?: Omit<Place, "short">;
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
    ...some("questCuriosity").map(({ names }) => ({
      before: `Curiosity of a quest: ${names.join(", ")}`,
      short: { before: "Curiosity of a quest" },
    })),
    ...(some("fortress").length > 0 ? [{ before: `Fortress${levels.length > 0 ? `, danger ${oneOf(levels.map(String))}` : ""}` }] : []),
    ...(some("battle").length > 0 ? [{ before: "After battles" }] : []),
    ...forUs
      .filter(({ way }) => way !== "heroGear" && way !== "heroSkill" && way !== "worldHero")
      .toSorted((a, b) => Number(!!a.oneOfSeveral) - Number(!!b.oneOfSeveral))
      .map((source) => sourceInRow(source, faction)),
    ...(heroes.length > 1
      ? [{ before: `${heroes.length} heroes come with it`, short: { before: `With ${heroes.length} heroes` } }]
      : heroes.map(withHero)),
    ...worldHeroesOf(forUs).map((source) => sourceInRow(source, faction)),
    ...(skills.length > 1
      ? [{ before: `${skills.length} hero skills can give it`, short: { before: `${skills.length} hero skills` } }]
      : skills.map((skill) => sourceInRow(skill, faction))),
  ];
  // Some quests stand twice in the game's file, one for each story of a faction.
  return withoutTwins(all);
}

const withoutTwins = (places: Place[]) => [...new Map(places.map((place) => [inWords(place), place])).values()];

/** The name of an item takes two lines, so its places take no more. A line of their column has about so many letters. */
const [mostInRow, lettersInLine] = [2, 24];

/** A line breaks between two words. */
function linesIn(words: string): number {
  let [lines, letters] = [0, lettersInLine];
  for (const { length } of words.split(" ")) {
    letters += 1 + length;
    if (letters > lettersInLine) [lines, letters] = [lines + 1, length];
  }
  return lines;
}

const linesOf = (places: Place[]) => places.reduce((lines, place) => lines + linesIn(inWords(place)), 0);

/** All of them if they fit into a row, else in fewer words, and as many as fit, with "(and 2 more)" behind the last. */
export function shortened(places: Place[]): { first: Place[]; more: number } {
  if (linesOf(places) <= mostInRow) return { first: places, more: 0 };
  const short = places.map((place) => place.short ?? place);
  const all = withoutTwins(short);
  if (linesOf(all) <= mostInRow) return { first: all, more: 0 };
  const first = all.slice(0, 1);
  for (const place of all.slice(1)) if (linesOf([...first, place]) <= mostInRow) first.push(place);
  const said = first.map(inWords);
  return { first, more: short.filter((place) => !said.includes(inWords(place))).length };
}

/** Whether the row says all that is known: everything in it can be followed, and nothing stands together under a number. */
export function isAllInRow(item: Item, places: LootPlace[], faction: Ref | undefined): boolean {
  const all = placesOf(item, places, faction);
  return (
    linesOf(all) <= mostInRow &&
    all.every(({ thing }) => thing) &&
    item.sources.every((source) => isFor(source, faction) && !source.era && !source.sometimes && source.onlyFor.length <= 1)
  );
}

/** Those who come with the item say so already. */
export const worldHeroesOf = (sources: Source[]) =>
  sources.filter(({ way, from }) => way === "worldHero" && !sources.some((other) => other.way === "heroGear" && other.from?.key === from?.key));

const named = ({ from, name }: Source): Place => (from ? { thing: from } : { before: name });

function withHero(hero: Source): Place {
  const { before = "", thing } = named(hero);
  return { before, thing, after: " comes with it", short: { before: `With ${before}`, thing } };
}

/**
 * "Quest: The Long Way, can give it, if you choose Trust", and without a chosen faction "Quest of the Last Lords: The Long Way". What gives one
 * of several things is no sure way, and says so: "One of 38 from the quest The Long Way".
 */
function sourceInRow(source: Source, faction: Ref | undefined): Place {
  const [owner, ...others] = source.onlyFor;
  const whose = owner && others.length === 0 && !faction && owner.name;
  const { before = "", thing } = named(source);
  const answer = source.answer ? `, ${answerInWords(source)}` : "";
  if (source.oneOf) {
    return {
      before: `One of ${source.oneOf} from the ${wayOf(source).toLowerCase()} ${before}`,
      thing,
      after: `${whose ? ` (${whose})` : ""}${answer}`,
      short: { before: `${wayOf(source)} reward, one of ${source.oneOf}` },
    };
  }
  const its = `${thing || before ? ": " : ""}${before}`;
  return {
    before: `${wayOf(source)}${whose ? ` of the ${whose}` : ""}${its}`,
    thing,
    short: { before: `${wayOf(source)}${its}`, thing },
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
