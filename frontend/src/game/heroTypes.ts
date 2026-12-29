/** The answer for the tabs Heroes and Skills. The rules at the top of types.ts hold here too. */
import type { Yield } from "./cityTypes";
import type { Ability, Active, EffectLine, Ref, Source, Text, ThingWithFiles } from "./types";
import type { UnitClass } from "./unitTypes";

/** GET /api/game/heroes: everything these two tabs show. What heroes share stands once; a hero names it by Ref. */
export interface HeroesAnswer {
  /** Some that only a quest gives are marked as internal in the game file, and are not here. Do not call this list complete. */
  heroes: Hero[];
  /** By name. A hero and a skill tree say the name. */
  classes: HeroClass[];
  /** What the `unitClass` of a hero does. */
  unitClasses: UnitClass[];
  /** Might, Determination, Intuition and Resilience, in this order. */
  attributes: HeroAttribute[];
  traits: HeroTrait[];
  councilorEffects: CouncilorEffect[];
  /** Every ability of these heroes. What a skill or an item gives is not here. */
  abilities: Ability[];
  trees: SkillTree[];
  skills: HeroSkill[];
  /**
   * Dust for a hero on the market: hirePrices[how many heroes the player has hired there before][level of the hero - 1]. Before discounts. In
   * the game the prices go on rising after the last row and the last level; we do not know them.
   */
  hirePrices: number[][] | null;
  rules: HeroRules;
}

/** Each is null when it is not known. */
export interface HeroRules {
  /** Everything that offers a choice of heroes. The player takes one of them. Technologies first, by Era. */
  drafts: Draft[] | null;
  /** Heroes on the market. A price without the upkeep says too little: print both. */
  mercenaries: {
    /** The District that opens the market. */
    needs: Ref | null;
    /** The level of new ones by the Tidefall that brings them. One that another empire dismissed can have a higher level. */
    level: Rise | null;
    /** Dust each turn that such a hero costs more than another, by the level of the hero. */
    upkeep: Rise | null;
  };
  /** Of the Council. The effect of a Councilor belongs to a kind of Councilor and works in any seat. */
  seats: Seat[] | null;
  /** Dust for a change in the Council after the first turn of a Monsoon, by how often the player paid for one. In that turn it is free. */
  seatChange: Rise | null;
  /** The level that a hero needs to build a Haven. */
  havenLevel: number | null;
}

/** It begins with first and rises by more each time: first + more × (n - 1). */
export interface Rise {
  first: number;
  more: number;
}

export interface Draft {
  /** The technology or the deed that starts it. */
  by: Ref;
  /** Of the technology. */
  era?: number;
  /** What to do for the deed: "Be the first to …". */
  text?: Text;
  /** amount: how many there are to choose from. */
  heroes: { amount: number; fromLevel: number; toLevel: number };
}

export interface Seat {
  name: string;
  /** How many Monsoons must have started. Absent: it does not wait for one, see words. */
  monsoons?: number;
  /** Empty: every faction can have it. */
  onlyFor: Ref[];
  /** Who has it and what opens it, in a sentence. */
  words: string;
}

export interface Hero extends ThingWithFiles {
  /** Six names stand twice, in two factions. Always print the faction. */
  ref: Ref;
  /** Absent: a hero of the world, of no faction. */
  faction?: Ref;
  /** The name of the class: "Archer". */
  heroClass: string;
  unitClass: Ref;
  /** At level 1, without what the hero wears. */
  start: HeroNumbers;
  /** The same, with what the hero wears. */
  withGear: HeroNumbers;
  /** What each further level adds by itself. The damage counts for the lowest and the highest. */
  perLevel: { health: number; damage: number };
  /** With its weapon, in tiles; 1 is the tile beside it. */
  range: number;
  /** What the hero wears when it comes. */
  gear: Ref[];
  traits: Ref[];
  councilorEffect: Ref;
  /** Its own first, then those of its class. */
  abilities: Ref[];
  /** Where it can learn its skills. */
  trees: Ref[];
  /** Every way to get the hero. */
  sources: Source[];
  /** A Hero Draft offers it only to its own faction, and to an empire where Population of that faction lives. Absent: to all, or never (see sources). */
  drawnWithPopulation?: true;
  lore?: Text;
}

export interface HeroNumbers {
  health: number;
  damageMin: number;
  damageMax: number;
  defense: number;
  /** A fraction: 0.05 is 5%. */
  criticalChance: number;
  movement: number;
  might: number;
  determination: number;
  intuition: number;
  resilience: number;
}

export interface HeroClass {
  name: string;
  text?: Text;
}

/** What one point does stands in the text, and where the game's text is wrong, the right amount in `really`. */
export interface HeroAttribute {
  number: "might" | "determination" | "intuition" | "resilience";
  ref: Ref;
  text?: Text;
  really?: EffectLine["really"];
}

export interface HeroTrait {
  ref: Ref;
  effects: EffectLine[];
  /** The numbers of a hero with it have in them already what it adds. */
  counted: boolean;
}

export interface CouncilorEffect {
  ref: Ref;
  /** The kind of Councilor that it makes of a hero: "Defense Councilor". It has the name of a seat, but the effect works in any seat. */
  seat: string;
  /** What it gives, as numbers, as for a building. The words are in effects. A line that takes something away is not here. */
  yields: Yield[];
  effects: EffectLine[];
}

export interface SkillTree {
  /** Most trees are called "Hybrid Skill Tree". Print the faction and the class. */
  ref: Ref;
  /** synergy: for one class of one faction. */
  type: "class" | "faction" | "synergy";
  /** Absent for a tree of a class, and for the heroes of the world. */
  faction?: Ref;
  /** The name of the class. Absent for a tree of a faction. */
  heroClass?: string;
  /** Lowest first. The level of the hero opens these skills; 0 is from the start. */
  levels: { level: number; skills: Ref[] }[];
}

export interface HeroSkill {
  ref: Ref;
  /** The hero's level that opens it; the same in every tree. 0 is from the start. */
  level: number;
  /** Absent: it always works. */
  active?: Active;
  effects: EffectLine[];
  /** Lines of its tooltip that never happen by the rules of the game, as with an ability. */
  never?: EffectLine[];
  /** The hero must have all of these first. */
  needs: Ref[];
  /** A hero who has one of these no longer has this one. */
  replacedBy: Ref[];
}
