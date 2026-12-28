import type { Cost, EffectLine, Ref, Source, Text } from "./types";

/** GET /api/game/cities: everything the page of Districts, improvements and resources shows. */
export interface CitiesAnswer {
  /** By name. The higher levels are inside, and are no Districts of their own. */
  districts: District[];
  /** The Districts that do not count as a "District" when a price grows, by name. */
  notInPrices: { name: string; district?: Ref }[];
  /** The Districts that count as more than one neighbour when another District levels up, by name. */
  levelWeights: LevelWeight[];
  improvements: Building[];
  /** The resources that the market has, in the order of the game. */
  resources: Resource[];
  /** What holds for every resource, in whole sentences. */
  resourceRules: {
    buying: string | null;
    selling: string | null;
    /** What a Resource Booster costs and how long it lasts. Only for a resource with something in booster. */
    booster: string | null;
  };
}

/** An improvement, or what a District has in common with one. */
export interface Building {
  /** A common improvement and the version of one faction can have the same name. Only the key tells them apart. */
  ref: Ref;
  /** The first Era in which anybody can have it. Absent: it does not come with an Era (see sources). */
  era?: number;
  /** The first Era of each faction. Empty: the same for all. */
  eraByFaction: { faction: Ref; era: number }[];
  /** Only these factions of the game can have it. Empty: all of them. For a faction that is not named here it is closed. */
  onlyFor: Ref[];
  /** The one that this faction cannot have, because it has this one in its place. */
  standsFor?: Ref;
  /** Absent: as many as the player likes. A settlement is a City or a camp. */
  limit?: "onePerCity" | "onePerEmpire" | "onePerSettlement" | "onePerTerritory" | "onePerWorld";
  /** A growing price is a rule, as one sentence of the game. */
  costs: Cost[];
  /** What it gives, as numbers, to filter and sort by; for a District with what its neighbours add. The words are in effects. */
  yields: Yield[];
  effects: EffectLine[];
  /** Units that come with it, once. */
  givesUnits: { unit: Ref; amount: number }[];
  /** Each way lets a City build it. Empty: nothing has to be researched, found or won. */
  sources: Source[];
  lore?: Text;
}

/** One line of effects or adjacency. A line that takes something away is not here. */
export interface Yield {
  of: "approval" | "dust" | "food" | "fortification" | "industry" | "influence" | "science";
  /** Absent: the line gives a share, such as +15%, or a formula. */
  amount?: number;
  /** What it depends on, in the words of the line: "for each adjacent River". Absent: the building always gives it. */
  when?: string;
}

/** At its first level. */
export interface District {
  building: Building;
  /** Who builds it, in a sentence. Only for one that no City builds. */
  builtBy?: string;
  /** What its neighbours add. */
  adjacency: EffectLine[];
  /** What each one that stands in the City does to the price of the next one there. */
  priceChanges: EffectLine[];
  /** Where it can stand; all of these hold. text null: there is a rule, but no words for it. */
  placement: { text: Text | null }[];
  levels: DistrictLevel[];
}

export interface DistrictLevel {
  /** 2 or 3. */
  number: number;
  name: string | null;
  /** What must stand beside it, for each group of factions. A faction that none of them is for never gets this level. */
  needs: {
    amount: number;
    /** The District that counts. Absent: any. */
    of?: Ref;
    /** Empty: for all factions. */
    onlyFor: Ref[];
    /** Written only when true: the game data does not say that these factions can have this level. Say "not certain" beside it. */
    notConfirmed?: true;
  }[];
  /** On top of the levels below it. The same line once more means: the same again. */
  adds: EffectLine[];
}

export interface LevelWeight {
  name: string;
  /** Absent: it has no page, such as the City Hall. */
  district?: Ref;
  /** It counts as so many. */
  weight: number;
  /** Empty: for all factions. */
  onlyFor: Ref[];
  /** The game's own sentence for it. */
  text: Text;
}

export interface Resource {
  ref: Ref;
  group: "luxury" | "strategic";
  text?: Text;
  /** first: in Dust, while the market has none of it. rule: how it goes on from there. */
  marketPrice: { first: number; rule: string } | null;
  /** What it gives when it is spent on a Resource Booster. Empty: it cannot be. */
  booster: EffectLine[];
  extractor?: { ref: Ref; costs: Cost[]; effects: EffectLine[] };
  /** What is paid with it: extractors, improvements, Districts and units. */
  usedBy: Ref[];
}
