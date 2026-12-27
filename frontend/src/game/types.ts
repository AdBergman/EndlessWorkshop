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
  text: Text;
  /** Belongs under the line before it, such as "When it burns:". */
  under?: true;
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

/** GET /api/game/units: everything the units page shows. */
export interface UnitsAnswer {
  units: Unit[];
  /** The class of every one of these units, once. A unit names it by Ref. */
  classes: UnitClass[];
  /** Every ability of these units, once. A unit names them by Ref. */
  abilities: Ability[];
}

/** Its effects are those of every unit of the class. */
export interface UnitClass {
  ref: Ref;
  effects: EffectLine[];
}

export interface Ability {
  ref: Ref;
  effects: EffectLine[];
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
  /** recruit: the price of a first form. upgrade: the price of evolving a unit into it. */
  purpose: "recruit" | "upgrade";
  /** Absent when the price is a rule. */
  amount?: number;
  /** For a price that depends on what the player has built, in the game's words: "40 + 10 × Lamp Posts". No unit has one today. */
  rule?: string;
  /** A resource or a term, such as Industry or Dust. */
  currency: Ref;
  /**
   * The price holds from this Era until the next entry of the same currency. The first entry is the price when the unit
   * can first be had. Absent: the same in every Era.
   */
  fromEra?: number;
}

export interface Source {
  way:
    | "ability"
    | "eraEffect"
    | "event"
    | "evolution"
    | "gauge"
    | "improvement"
    | "minorFaction"
    | "population"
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
  /** build: may then be built in a city. evolution: may then be evolved. Absent: gives the unit itself. */
  opens?: "build" | "evolution";
  era?: number;
  /** Which step of the gauge or population. */
  step?: number;
  /** Only in some versions of the quest. */
  sometimes: boolean;
  /** Only for these factions of the game. Empty: for all of them. Factions that players make are not counted. */
  onlyFor: Ref[];
}
