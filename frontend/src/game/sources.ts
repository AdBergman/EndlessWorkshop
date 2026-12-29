import { isFor } from "./isFor";
import type { Named } from "./named";
import type { Source } from "./types";
import { anyOf } from "./words";

const wayWords: Record<Source["way"], string> = {
  ability: "Ability",
  draw: "Hero Draft",
  eraEffect: "Era effect",
  event: "Event",
  evolution: "Evolution",
  gauge: "Gauge",
  heroGear: "Hero's equipment",
  heroSkill: "Hero skill",
  improvement: "Improvement",
  market: "Mercenary",
  minorFaction: "Minor faction",
  population: "Population",
  profile: "Profile",
  quest: "Quest",
  startingArmy: "Starting army",
  technology: "Technology",
  trait: "Trait",
  victoryPath: "Victory path",
  worldHero: "World hero",
};

export const wayOf = (source: Pick<Source, "way">) => wayWords[source.way];

/** "if you choose Pious": for a quest or an event that gives the thing for some of its answers only. */
export const answerInWords = ({ answer }: Pick<Source, "answer">) => answer && `if you choose ${answer}`;

/** The ways to get a thing, the surest first. Without evolving a unit: what it evolves from tells that. */
export function sourcesOf(thing: { sources: Source[]; fromTheStart?: boolean }): Source[] {
  const rank = (source: Source) => {
    // Some of the first army can be built only from a later Era on. Then what brings them in that Era says more.
    if (source.way === "startingArmy") return thing.fromTheStart === false ? 3 : 0;
    if (source.sometimes || needsLuck.includes(source.way)) return 4;
    return isUsual.includes(source.way) ? 1 : 2;
  };
  return thing.sources.filter((source) => source.way !== "evolution").toSorted((a, b) => rank(a) - rank(b));
}

const isUsual: Source["way"][] = ["technology", "minorFaction"];
const needsLuck: Source["way"][] = ["quest", "event", "worldHero"];

/** A technology or a gauge unlocks things and has a name of its own. The other ways say what they are: "Starting army". */
const isUnlock = ({ way }: Source) => way === "technology" || way === "gauge";

/** In a few words: the name of a technology or a gauge, and of anything else what it is. The details say all. */
export function sourceInWords(source: Source): string {
  const name = isUnlock(source) ? (source.from?.name ?? source.name) : undefined;
  if (!name) return wayOf(source);
  return source.step ? `${name}, step ${source.step}` : name;
}

/**
 * "Unlocked by Scientific Charter, Era 1 or 2", or "Population: Last Lord". Only the surest way, and of a technology all that do it: the
 * thing itself tells the rest. For the faction that a reader plays, where it can have the thing.
 *
 * @param withEra not where the Era stands beside it already
 */
export function surestInWords(sources: Source[], mine?: Named, withEra = true): string | undefined {
  const own = mine ? sources.filter((source) => isFor(source, mine)) : [];
  const [first, ...others] = sourcesOf({ sources: own.length > 0 ? own : sources });
  if (!first) return undefined;
  if (first.way !== "technology") {
    const name = first.from?.name ?? first.name;
    return isUnlock(first) ? `Unlocked by ${sourceInWords(first)}` : [wayOf(first), name].filter(Boolean).join(": ");
  }
  const same = [first, ...others.filter(({ way }) => way === "technology")];
  const eras = withEra ? [...new Set(same.flatMap(({ era }) => era ?? []))].sort() : [];
  return `Unlocked by ${anyOf([...new Set(same.map(sourceInWords))])}${eras.length > 0 ? `, Era ${anyOf(eras.map(String))}` : ""}`;
}
