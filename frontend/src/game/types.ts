/**
 * What the backend answers under /api/game. Written by hand; the files in answers/ are written by backend tests, so
 * TypeScript fails when the two differ.
 *
 *   T | null     null: the game file does not say. Print "Not known", never 0.
 *   field?: T    absent: there is none, or it does not apply. Print nothing, or the words of the page.
 *   T[]          empty: none.
 */

/** Everything with a page of its own. */
export type Kind =
  | "ability"
  | "action"
  | "battleSkill"
  | "constructionAction"
  | "costModifier"
  | "councilorEffect"
  | "deed"
  | "district"
  | "equipment"
  | "eraEffect"
  | "extractor"
  | "factionAction"
  | "hero"
  | "heroSkill"
  | "heroSkillTree"
  | "improvement"
  | "majorFaction"
  | "minorFaction"
  | "narrativeEvent"
  | "naturalWonder"
  | "notable"
  | "partnerEffect"
  | "pointOfInterest"
  | "population"
  | "quest"
  | "resource"
  | "resourceDeposit"
  | "status"
  | "technology"
  | "term"
  | "terrain"
  | "trait"
  | "treaty"
  | "unit"
  | "unitClass"
  | "victoryCondition"
  | "victoryPath";

/** A link. The page makes the address from kind and key; it never reads anything out of a key. */
export interface Ref {
  kind: Kind;
  key: string;
  name: string;
}

/** What a City can give. */
export type YieldKind = "approval" | "dust" | "food" | "fortification" | "industry" | "influence" | "science";

/** Text ready to print, in pieces. Pieces follow each other without a space; "\n" is a line break. */
export type Text = Piece[];

export interface Piece {
  /** Absent for a piece that is only an icon: its word already stands beside it. */
  text?: string;
  /** The name of a game icon. It stands before the text. */
  icon?: string;
  link?: Ref;
  bold?: true;
  italic?: true;
}

/** One line of what a thing does. */
export interface EffectLine {
  /** What the game's tooltip says. */
  text: Text;
  /** Belongs under the line before it, such as "When it burns:". */
  under?: true;
  /**
   * Only where the tooltip is wrong: the whole amount by the game's rules, "8 per Determination + 4 per Might". Print it first, and the
   * text small below it: "The game's tooltip says …". The text then holds all lines of the tooltip about this amount.
   */
  really?: string;
}

/** GET /api/game/info: what is true for the whole game. */
export interface InfoAnswer {
  /** The version of the game that the numbers on this site come from. */
  gameVersion: string;
  /** How much of the game data could not be read. For the release, not for a page. */
  leftOut: number;
  /** The factions a player can choose, by name. */
  majorFactions: MajorFaction[];
  /** How many Eras a game has. */
  eras: number;
}

export interface MajorFaction extends Ref {
  /** What is worth nothing to it: Food for the Last Lords. */
  noUseFor: YieldKind[];
}

/** GET /api/game/things/{key}/preview: a tooltip. */
export interface Preview {
  ref: Ref;
  /**
   * Known for units, heroes, technologies, districts and improvements; there absent means none. Of any other kind we do not
   * know it yet, also where it has one.
   */
  faction?: Ref;
  text?: Text;
  /** At most six. */
  effects: EffectLine[];
}

/** GET /api/game/search?q=: at most twenty things, the best first. */
export interface SearchAnswer {
  /** The question as it was typed. */
  q: string;
  hits: Hit[];
}

export interface Hit {
  ref: Ref;
  /** Known for the same kinds as in a Preview. */
  faction?: Ref;
  /** The words that match, or if the name matches, the first thing the game says about it. Absent: it says nothing. */
  line?: string;
}

/** GET /api/game/units: everything the units page shows. */
export interface UnitsAnswer {
  units: Unit[];
  /** The class of every one of these units, once. A unit names it by Ref. */
  classes: UnitClass[];
  /** Every ability of these units, once. A unit names them by Ref. */
  abilities: Ability[];
  /** What a critical hit deals, in percent of a unit's highest damage: 150. */
  criticalDamagePercent: number | null;
}

/** Its effects are those of every unit of the class. */
export interface UnitClass {
  ref: Ref;
  effects: EffectLine[];
}

export interface Ability {
  ref: Ref;
  effects: EffectLine[];
  /** Comes with the class of a unit, and says what the class says already, sometimes in other words. */
  ofClass?: true;
}

export interface Unit {
  ref: Ref;
  /** Absent: belongs to no faction. */
  faction?: Ref;
  unitClass: Ref;
  /** Evolution steps from the first form, which is 0. */
  tier: number;
  /** Absent: this is a first form. */
  evolvesFrom?: Ref;
  combat: Combat | null;
  /** In tiles; 1 is the tile beside it. */
  range: number;
  /** In Dust per turn. */
  upkeep: number | null;
  /** Can be had before Era 1. Then there is no era. */
  fromTheStart: boolean;
  /** The first Era in which it can be had. Absent: from the start, or it does not come with an Era (see sources). */
  era?: number;
  costs: Cost[];
  abilities: Ref[];
  /** Every way to get it. */
  sources: Source[];
  lore?: Text;
}

export interface Combat {
  health: number;
  damageMin: number;
  damageMax: number;
  defense: number;
  /** A fraction: 0.05 is 5%. */
  criticalChance: number;
  movement: number;
}

export interface Cost {
  /** recruit: the price of a first form. upgrade: the price of evolving a unit into it. build: the price in a City. */
  purpose: "recruit" | "upgrade" | "build";
  /** Absent when the price is a rule. */
  amount?: number;
  /** For a price that depends on what the player has built, in the game's words: "40 + 10 × Lamp Posts". No unit has one today. */
  rule?: string;
  /**
   * The parts of a price that grows: the next one costs from, and each amount once for every District it counts. Only the Districts of
   * the same City count. So the first three cost from, from + a and from + 2a, where a is the sum of the amounts with itself.
   * Absent: it does not grow, or its rule is of another form; then print rule. A highest price and what a trait changes are only in rule.
   */
  grows?: {
    from: number;
    /** Empty: nothing that is built raises it, only a trait changes it. Then print from alone, without "from". */
    by: {
      amount: number;
      /** One of what is counted: "District", "Food District", "Altar". */
      per: string;
      /** The District with this price counts too. */
      itself: boolean;
    }[];
  };
  /** A resource or a term, such as Industry or Dust. */
  currency: Ref;
  /**
   * The price holds from this Era until the next entry of the same currency. The first entry is the price when the unit
   * can first be had. Absent: the same in every Era.
   */
  fromEra?: number;
  /** The game's data has it, but it looks like a leftover. Show it with that doubt, and never add it to a sum. */
  notConfirmed?: true;
}

export interface Source {
  way:
    | "ability"
    /** It can be among the heroes that a player is offered. */
    | "draw"
    | "eraEffect"
    | "event"
    | "evolution"
    | "gauge"
    /** A hero comes with it. */
    | "heroGear"
    /** A hero who has learned the skill can make or find it. */
    | "heroSkill"
    | "improvement"
    | "market"
    | "minorFaction"
    | "population"
    /** It comes with the profile of the player, from outside the game. */
    | "profile"
    | "quest"
    | "startingArmy"
    | "technology"
    | "trait"
    | "victoryPath"
    | "worldHero";
  /** What gives it; for startingArmy the trait that sets the army. Absent: it has no page. */
  from?: Ref;
  /** Its name when it has no page. Both absent: the game has no name for it. */
  name?: string;
  /** build: may then be built in a city. evolution: may then be evolved. research: may then be researched. Absent: gives the thing itself. */
  opens?: "build" | "evolution" | "research";
  era?: number;
  /** Which step of the gauge or population. */
  step?: number;
  /** Only in some versions of the quest. */
  sometimes: boolean;
  /** It gives one of several things, so perhaps another. Say "can give", never "gives". */
  oneOfSeveral?: true;
  /** Only for these factions of the game. Empty: for all of them. Factions that players make are not counted. */
  onlyFor: Ref[];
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
  /** As they were saved. Read technologies instead. */
  techIds: string[];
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
  /** The faction of the build can have it. False without a technology. */
  forThisFaction: boolean;
}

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

export interface Technology {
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
}
