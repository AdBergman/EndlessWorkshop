import type { Cost, EffectLine, Ref, Source, Text, ThingWithFiles, YieldKind } from "./types";

/** GET /api/game/cities: everything the page of Districts, improvements and resources shows. */
export interface CitiesAnswer {
  /** By name. The higher levels are inside, and are no Districts of their own. */
  districts: District[];
  /** The Districts that do not count as a "District" when a price grows, by name. */
  notInPrices: { name: string; district?: Ref }[];
  /** The Districts that count as more than one neighbour when another District levels up, by name. */
  levelWeights: LevelWeight[];
  /** The Districts that do not count at all when another District levels up, by name. */
  notForLevels: Ref[];
  improvements: Building[];
  /** The resources that the market has, in the order of the game. */
  resources: Resource[];
  /** What holds for every resource, in whole sentences. */
  resourceRules: {
    /** A buyer pays the market's price so many times. */
    buying: number | null;
    /** A seller gets it so many times. */
    selling: number | null;
    /** What a Resource Booster costs, in its resource, and how long it lasts. Only for a resource with something in booster. */
    booster: {
      forEachCity: number;
      /** So many Cities count at least. */
      leastCities: number;
      /** For each Territory beyond one for each City. */
      forEachOtherTerritory: number;
      turns: number;
      /** The speed of the game changes that price, but not how long it lasts. */
      followsSpeed: boolean;
    } | null;
    /** What a Resource Deposit does. Empty if they are not all the same. */
    onEveryDeposit: EffectLine[];
  };
}

/** An improvement, or what a District has in common with one. */
export interface Building extends ThingWithFiles {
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
  /** What has to be paid in these is less with it, such as Food for "-25% Food consumption". */
  saves: YieldKind[];
  effects: BuildingLine[];
  /** Units that come with it, once. */
  givesUnits: { unit: Ref; amount: number }[];
  /** Each way lets a City build it. Empty: nothing has to be researched, found or won. */
  sources: Source[];
  lore?: Text;
}

export interface BuildingLine extends EffectLine {
  /**
   * The Districts that the line names. A faction that can have none of them (see onlyFor of each) gets nothing from the line.
   * Empty: it names none with a page.
   */
  districts: Ref[];
  /** These factions begin with a trait that takes the line away. Absent: nobody does. */
  notFor?: Ref[];
  /** What a District says of the line at its second level and above, where the game's data does not say how much more it gives there. */
  atHigherLevels?: Text;
}

/** One line of effects or adjacency. A line that takes something away is not here. */
export interface Yield {
  of: YieldKind;
  /** Absent: the line gives a share, such as +15%, or a formula. */
  amount?: number;
  /** What it depends on, in the words of the line: "for each adjacent River". Absent: the building always gives it. */
  when?: string;
  /** Written only when true: it gives the amount for each level that it has itself. */
  perLevel?: true;
  /** The same as in the line of effects; for a neighbour, the Districts that it can be. */
  districts: Ref[];
}

/** At its first level. */
export interface District extends ThingWithFiles {
  building: Building;
  /** Who builds it, in a sentence. Only for one that no City builds. */
  builtBy?: string;
  /** What its neighbours add. */
  adjacency: Adjacency[];
  /** What each one that stands in the City does to the price of the next one there. */
  priceChanges: EffectLine[];
  /** Where it can stand; all of these hold. text null: there is a rule, but no words for it. */
  placement: {
    text: Text | null;
    /** Written only when true: the words are the game's own. The others are Atelier's. */
    byGame?: true;
  }[];
  levels: DistrictLevel[];
  /** The sentence about the levels with needs that are notConfirmed. Absent: there are none. */
  doubt?: string;
  /** What a faction's traits add, only for factions whose traits do. What they take away stands on the lines of the building, as notFor. */
  traits: DistrictTraits[];
}

export interface DistrictTraits {
  faction: Ref;
  /** About this kind of District. */
  lines: EffectLine[];
  /** About every District of the faction, or every one of a higher level. */
  general: EffectLine[];
}

/** What one kind of neighbour adds. */
export interface Adjacency {
  text: Text;
  of?: YieldKind;
  /** Below 0 for a loss. */
  amount?: number;
  /** Every neighbour of this kind counts. false: one is enough, and a second one adds nothing. */
  each: boolean;
  /** What the neighbour is; any of these. */
  beside: {
    /** For several Districts the name of the most common one: "Works" for the Works and the Sand Fabrik. */
    name: string;
    /** Empty: it is no District, such as a River, or a District of any kind. A faction that can have none of them gets nothing. */
    districts: Ref[];
    /** These Districts count from this level on, and the name says so: "District - Level 2 or 3". Absent: at any level. */
    fromLevel?: number;
  }[];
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
    /** Written only when true: the game data does not say that these factions can have this level. District.doubt says it in a sentence. */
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

export interface Resource extends ThingWithFiles {
  ref: Ref;
  group: "luxury" | "strategic";
  text?: Text;
  marketPrice: MarketPrice | null;
  /** What it gives when it is spent on a Resource Booster. Empty: it cannot be. */
  booster: EffectLine[];
  extractor?: { ref: Ref; costs: Cost[]; effects: EffectLine[] };
  /** Where it lies on the map. */
  deposit?: Ref;
  /** What else gives it than its extractor, by name, with the lines about it. Anything that a player can have or meet, such as a natural wonder. */
  givenBy: { ref: Ref; faction?: Ref; effects: EffectLine[] }[];
  /** What is paid with it: extractors, improvements, Districts and units. */
  usedBy: Ref[];
}

/** The market's price in Dust. A buyer pays more and a seller gets less: see resourceRules. */
export interface MarketPrice {
  /** While the market has none of it. */
  first: number;
  /** It never falls below this. */
  least: number;
  /** Each one bought there in the last so many turns adds so much. */
  forEachBought: number;
  turns: number;
  /** What it falls to with 0, 20 and 60 in stock, while nobody buys. It can be a half, such as 37.5. Empty: the site cannot tell. */
  atStock: { stock: number; price: number }[];
}
