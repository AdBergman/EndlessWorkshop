/** The answer for the tabs Heroes and Skills. The rules at the top of types.ts hold here too. */
import type { Ability, EffectLine, Ref, Source, Text } from "./types";

/** GET /api/game/heroes: everything these two tabs show. What heroes share stands once; a hero names it by Ref. */
export interface HeroesAnswer {
  /** Some that only a quest gives are marked as internal in the game file, and are not here. Do not call this list complete. */
  heroes: Hero[];
  /** By name. A hero and a skill tree say the name. */
  classes: HeroClass[];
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
}

export interface Hero {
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

/** What one point does stands in the text. */
export interface HeroAttribute {
  number: "might" | "determination" | "intuition" | "resilience";
  ref: Ref;
  text?: Text;
}

export interface HeroTrait {
  ref: Ref;
  effects: EffectLine[];
}

export interface CouncilorEffect {
  ref: Ref;
  /** The seat in the Council that the hero must take for it, as players see it: "Defense Councilor". */
  seat: string;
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
  active?: {
    /** How often, in words: "Once in a battle". */
    use: string;
    /** In tiles. 0: where the hero stands. Absent: as far as the hero's own attack. */
    range?: number;
  };
  effects: EffectLine[];
  /** The hero must have all of these first. */
  needs: Ref[];
  /** A hero who has one of these no longer has this one. */
  replacedBy: Ref[];
}
