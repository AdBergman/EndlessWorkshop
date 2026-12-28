import type { Source } from "./types";

const wayWords: Record<Source["way"], string> = {
  ability: "Ability",
  eraEffect: "Era effect",
  event: "Event",
  evolution: "Evolution",
  gauge: "Gauge",
  improvement: "Improvement",
  minorFaction: "Minor faction",
  population: "Population",
  quest: "Quest",
  startingArmy: "Starting army",
  technology: "Technology",
  trait: "Trait",
  victoryPath: "Victory path",
  worldHero: "World hero",
};

export const wayOf = (source: Source) => wayWords[source.way];

/** The ways to get a thing, the usual ones first. Without evolving a unit: what it evolves from tells that. */
export function sourcesOf(thing: { sources: Source[] }): Source[] {
  const isUsual = ({ way }: Source) => way === "technology" || way === "minorFaction";
  const sources = thing.sources.filter((source) => source.way !== "evolution");
  return sources.toSorted((a, b) => Number(isUsual(b)) - Number(isUsual(a)));
}
