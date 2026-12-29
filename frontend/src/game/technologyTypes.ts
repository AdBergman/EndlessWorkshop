import type { EffectLine, Ref, Source, Text, ThingWithFiles } from "./types";

/** GET /api/game/technologies: everything the technologies page shows. */
export interface TechnologiesAnswer {
  technologies: Technology[];
  /**
   * Science for the next technology: priceLists[technology.priceList][how many technologies the player has]. At normal speed,
   * without discounts. The list belongs to the technology; do not take it from the Era.
   */
  priceLists: number[][];
  /** Every Era but the first, which is there from the start. */
  eras: EraStart[];
}

export interface EraStart {
  era: number;
  /** So many technologies a player must have before this Era begins. Those that the faction begins with count. */
  technologies: number;
  /** What begins with it, by name. */
  brings: EraEffect[];
}

export interface EraEffect {
  /** A unit or a District that may be built from now on. Or, with the kind eraEffect, an effect of the Era: then print its effects. */
  thing: Ref;
  /** Only for these factions of the game. Empty: for all of them. */
  onlyFor: Ref[];
  /** What an effect of the Era does. Empty for a unit or a District: its own page says it. */
  effects: EffectLine[];
}

export interface Technology extends ThingWithFiles {
  /** Two technologies can have the same name, each for other factions. Only the key tells them apart. */
  ref: Ref;
  /** The Era in which it can be researched. Absent: it comes from a quest (see sources). */
  era?: number;
  /** The part of the research screen it stands in, as the game calls it: Defense, Discovery, Economy or Society. */
  field: string;
  /** Only for these factions of the game. Empty: for all of them. */
  onlyFor: Ref[];
  /** Which of the price lists, for the plan. Absent: it is never researched, a quest gives it finished. With an Era but without
   *  a price list, its price is not known. */
  priceList?: number;
  /**
   * The least Science a player pays for it: the price when its Era begins. Print "from 120 Science, rises with each
   * technology"; nobody pays the first prices of a list, because every faction begins with some technologies. Absent: it has no
   * Era, or its price is not known.
   */
  lowestPrice?: number;
  unlocks: Unlock[];
  gives: Gift[];
  /** The technology itself or what it opens, where research costs less with it. No price here counts that in. */
  makesResearchCheaper: Ref[];
  /** What it does. An unlock or a gift has a line here only where the game has a sentence for it. */
  effects: EffectLine[];
  /** All of them. */
  requires: Ref[];
  /** Whoever has one of these can no longer research this one, and the other way round. */
  excludes: Ref[];
  /** Ways to get it beside research. Empty: only by research. */
  sources: Source[];
  lore?: Text;
}

export interface Unlock {
  /**
   * action: an order for an army or a City. build: a City may build it. conversion: a City may turn its Industry into something
   * else. evolution: a unit the player has may become this one; it is not built.
   */
  opens: "action" | "build" | "conversion" | "evolution";
  /** Absent for a conversion: it has no page, but a name. */
  thing?: Ref;
  name?: string;
  /** What an action or a conversion does. */
  text?: Text;
}

/** Handed over at once. Exactly one of the three. */
export interface Gift {
  /** A piece of equipment, or a trait for the empire. */
  thing?: Ref;
  /** A choice of this many new Heroes. */
  heroes?: { amount: number; fromLevel: number; toLevel: number };
  /** An amount of Dust, or the game's rule for it: "40 + 10 × Era". */
  dust?: string;
  /** What that rule comes to in each Era, the first value for `from`. Without it only the rule is known. */
  byEra?: { count: "era"; from: number; values: number[]; lastHolds?: true };
}

/**
 * GET /api/builds/{uuid}: a saved build with what its words mean in today's game. Not under /api/game, and never kept by the
 * browser.
 */
export interface BuildAnswer {
  uuid: string;
  /** Can be empty. */
  name: string;
  /** As it was saved: a key, or a word that the site used before. Read faction instead. */
  selectedFaction: string;
  /** UTC, without a zone: "2025-11-03T20:15:00". */
  createdAt: string;
  /** Absent: the game has no such faction. */
  faction?: Ref;
  /** In the order of the build. */
  technologies: BuildStep[];
}

export interface BuildStep {
  /** What was saved: a key, or in builds from before February 2026 a name. */
  stored: string;
  /** Absent: the game no longer has it. Or a name was saved that several technologies have today, none of them for this faction. */
  technology?: Ref;
  /** What it was called, when the game no longer has it and a key was saved. Without it, stored is all we know. */
  oldName?: string;
}

/** GET /api/game/technologies/dropped: the names of technologies by the keys that are gone. The report of an old game has them. */
export type DroppedTechnologiesAnswer = Record<string, string>;
