import type { AddressChanges } from "@/app/useAddress";
import type { CouncilorEffect, Hero, HeroesAnswer, HeroTrait } from "@/game/heroTypes";
import { helpOf, isHelping, yieldsToChoose } from "@/game/helpsWith";
import { search, type SearchResult } from "@/game/sentences";
import type { EffectLine, Ref, YieldKind } from "@/game/types";
import { lineInWords, startsWith, waysInWords } from "./words";

/** A hero with what the answer says about its parts elsewhere. */
export interface KnownHero extends Hero {
  councilor?: CouncilorEffect;
  /** Its traits, with only the lines that say more than the attributes do. What a Haven gives stands first. */
  tellingTraits: HeroTrait[];
  /** The place of its kind of Councilor among all kinds. */
  councilorPlace: number;
}

function knownHeroes({ heroes, councilorEffects, traits, attributes, rules }: HeroesAnswer): KnownHero[] {
  const kinds = kindsOfCouncilor({ councilorEffects, heroes, rules });
  // An attribute is known by its name: "+2 Might".
  const isAttribute = (line: EffectLine) => attributes.some(({ ref }) => lineInWords(line).endsWith(` ${ref.name}`));
  return heroes.map((hero) => {
    const councilor = councilorEffects.find(({ ref }) => ref.key === hero.councilorEffect.key);
    return {
      ...hero,
      councilor,
      councilorPlace: councilor ? kinds.indexOf(councilor.seat) : kinds.length,
      tellingTraits: hero.traits
        .flatMap(({ key }) => traits.filter(({ ref }) => ref.key === key))
        .map((trait) => ({ ...trait, effects: trait.effects.filter((line) => !isAttribute(line)) }))
        .filter(({ effects }) => effects.length > 0)
        .sort((a, b) => Number(isOnHaven(b)) - Number(isOnHaven(a))),
    };
  });
}

const onHaven = / on Haven$/;
export const isOnHaven = ({ effects }: HeroTrait) => effects.some((line) => onHaven.test(lineInWords(line)));

/** "Haven: +2 Science per Hero Level": what it is for stands first. */
export function placeFirst(line: EffectLine): EffectLine {
  if (!onHaven.test(lineInWords(line))) return line;
  const end = line.text.at(-1)!;
  return { ...line, text: [{ text: "Haven: " }, ...line.text.slice(0, -1), { ...end, text: end.text?.replace(onHaven, "") }] };
}

/** "Economic Councilor" and the others, in the order in which their seats open. Of two at the same time, the one with more heroes. */
export function kindsOfCouncilor({ councilorEffects, heroes, rules }: Pick<HeroesAnswer, "councilorEffects" | "heroes" | "rules">): string[] {
  // A kind and a seat share their first word.
  const opens = (kind: string) => rules.seats?.find((seat) => seat.name.split(" ")[0] === kind.split(" ")[0])?.monsoons ?? Infinity;
  const amount = (kind: string) =>
    heroes.filter((hero) => councilorEffects.some(({ ref, seat }) => seat === kind && ref.key === hero.councilorEffect.key)).length;
  const kinds = [...new Set(councilorEffects.map(({ seat }) => seat))];
  return kinds.sort((a, b) => (opens(a) === opens(b) ? amount(b) - amount(a) : opens(a) - opens(b)));
}

/** The factions that somebody can play, by name. */
export const majorFactions = (heroes: Hero[]): Ref[] => factionsOf(heroes).filter(({ kind }) => kind === "majorFaction");

/** The major ones by name, then the minor ones. */
export function factionsOf(heroes: Hero[]): Ref[] {
  const byKey = new Map(heroes.flatMap(({ faction }) => (faction ? [[faction.key, faction]] : [])));
  return [...byKey.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, "en"));
}

/** Every filter of the heroes in the address, empty. */
export const noFilters: AddressChanges = { q: null, faction: null, class: null, council: null, way: null, helps: null, where: null, with: null };

/** The yield that the player is short of. */
export const helpsFrom = (params: URLSearchParams): YieldKind | undefined => yieldsToChoose.find((kind) => kind === params.get("helps"));

/** Where a hero helps: who looks for a councilor has no use for one who only helps a Haven. */
export const places = ["council", "haven", "battle"] as const;
type Place = (typeof places)[number];

/** All that a hero does, or only what it does in one place. */
function linesOf({ councilor, tellingTraits }: KnownHero, place?: Place): EffectLine[] {
  const inCouncil = councilor?.effects ?? [];
  const ofTraits = tellingTraits.flatMap(({ effects }) => effects);
  if (!place) return [...inCouncil, ...ofTraits];
  if (place === "council") return inCouncil;
  const { onIt = [], elsewhere = [] } = Object.groupBy(ofTraits, (line) => (onHaven.test(lineInWords(line)) ? "onIt" : "elsewhere"));
  return place === "haven" ? onIt : elsewhere.filter((line) => !isExperience(line));
}

/** Who learns faster fights no better for it. */
const isExperience = ({ text }: EffectLine) => text.some(({ icon }) => icon === "Experience");

/** What passes the filters. A faction is none of them: it only makes the groups. */
export function findHeroes(heroes: KnownHero[], params: URLSearchParams, faction: Ref | undefined): SearchResult<KnownHero> {
  const [heroClass, council, way, shared] = ["class", "council", "way", "with"].map((name) => params.get(name));
  const helps = helpsFrom(params);
  const place = places.find((one) => one === params.get("where"));
  const passing = heroes.filter(
    (hero) =>
      (!heroClass || hero.heroClass === heroClass) &&
      (!council || hero.councilor?.seat === council) &&
      ((!helps && !place) || linesOf(hero, place).some((line) => !helps || isHelping(line, helps))) &&
      (!way || hero.sources.some((source) => source.way === way)) &&
      (!shared || partsOf(hero).some(({ key }) => key === shared)),
  );
  return search(
    params.get("q") ?? "",
    passing,
    () => true,
    (hero) => {
      const who = [hero.ref.name, hero.faction?.name, hero.heroClass, hero.councilor?.seat].filter((name) => name !== undefined);
      return {
        name: hero.ref.name,
        who,
        // Only what the row shows. The names of traits and of what they give in the Council stand in the details.
        names: [...who, hero.unitClass.name, ...waysInWords(hero, faction)],
        does: [...(hero.councilor ? [hero.councilor] : []), ...hero.tellingTraits],
      };
    },
  );
}

/** The list of an address. */
export function heroesFor(answer: HeroesAnswer, params: URLSearchParams) {
  const heroes = knownHeroes(answer);
  const factions = majorFactions(heroes);
  const faction = factions.find(({ key }) => key === params.get("faction"));
  return { heroes, factions, faction, result: findHeroes(heroes, params, faction) };
}

/** What several heroes can share. */
export const partsOf = (hero: Hero): Ref[] => [hero.councilorEffect, ...hero.traits, ...hero.gear];

export interface HeroGroup {
  id: string;
  title: string;
  /** Said of all of them. */
  note?: string;
  faction?: Ref;
  heroes: KnownHero[];
}

/** For a faction: by how it gets them, its own first. Without one: by the faction they belong to. Most minor factions have only one. */
export function groupsOf(heroes: KnownHero[], faction: Ref | undefined): HeroGroup[] {
  if (!faction) {
    const of = (one: Ref) => heroes.filter((hero) => hero.faction?.key === one.key);
    const minor = factionsOf(heroes).filter(({ kind }) => kind === "minorFaction");
    return [
      ...majorFactions(heroes).map((one) => ({ id: one.key, title: one.name, faction: one, heroes: of(one) })),
      { id: "minor-factions", title: "Minor factions", heroes: minor.flatMap(of) },
      { id: "no-faction", title: "Of no faction", heroes: heroes.filter((hero) => !hero.faction) },
    ];
  }
  const some = (group: Group) => heroes.filter((hero) => groupFor(hero, faction) === group);
  return [
    { id: "own", title: faction.name, faction, heroes: some("own") },
    { id: "everybody", title: "For every faction", heroes: some("everybody") },
    {
      id: "population",
      title: "Once their Population lives in your empire",
      note: "a Hero Draft can offer them then",
      heroes: some("population"),
    },
    {
      id: "others",
      title: "Only from a quest of another faction",
      note: "a dismissed Hero can be hired by others as a Mercenary",
      heroes: some("others"),
    },
  ];
}

type Group = "own" | "everybody" | "population" | "others";

/** The easiest way in which a faction gets a hero. */
function groupFor({ faction: own, sources, drawnWithPopulation }: Hero, faction: Ref): Group {
  // A quest can give a faction a hero of another one.
  const isOwn = own?.key === faction.key || sources.some(({ onlyFor }) => onlyFor.some(({ key }) => key === faction.key));
  if (isOwn) return "own";
  const isDrawn = sources.some(({ way }) => way === "draw");
  const isForAll = ({ way, onlyFor }: Hero["sources"][number]) => onlyFor.length === 0 && !(way === "draw" && drawnWithPopulation);
  if (sources.some(isForAll)) return "everybody";
  return isDrawn ? "population" : "others";
}

/** Who is there from the start, then the kinds of Councilor, then the names. For a yield, who only saves some stands last. */
export function inPageOrder(heroes: KnownHero[], faction: Ref | undefined, helps?: YieldKind): KnownHero[] {
  const isFirst = (hero: KnownHero) => Number(startsWith(hero, faction ?? hero.faction));
  const gives = (hero: KnownHero) => Number(linesOf(hero).some((line) => helpOf(line, helps) === "gives"));
  return heroes.toSorted(
    (a, b) => gives(b) - gives(a) || isFirst(b) - isFirst(a) || a.councilorPlace - b.councilorPlace || a.ref.name.localeCompare(b.ref.name, "en"),
  );
}

/** The attribute that most heroes have. More than that is a strength, less a weakness. */
export function usualAttribute(heroes: Hero[]): number {
  const all = heroes.flatMap(({ start }) => [start.might, start.determination, start.intuition, start.resilience]);
  return all.sort((a, b) => a - b).at(all.length / 2) ?? 0;
}
