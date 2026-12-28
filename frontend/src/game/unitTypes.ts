import type { Cost, EffectLine, Ref, Source, Text } from "./types";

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
