import type { Ability, Cost, EffectLine, Ref, Source, Text, ThingWithFiles } from "./types";
import type { UnitBonus } from "./winningTypes";

/** GET /api/game/units: everything the units page shows. */
export interface UnitsAnswer {
  units: Unit[];
  /** The class of every one of these units, once. A unit names it by Ref. */
  classes: UnitClass[];
  /** Every ability of these units, once. A unit names them by Ref. */
  abilities: Ability[];
  /** What a critical hit deals, in percent of a unit's highest damage: 150. */
  criticalDamagePercent: number | null;
  /**
   * What a unit gains with each level of veterancy, from level 1. The same for all: the game names no unit that is an exception, and heroes
   * have levels of their own. The levels add up: at level 3 a unit has health × (1 + the first three healthPercent / 100), the same for
   * damageMin and damageMax, and the first three defense more. The game file does not say how the game rounds the result.
   */
  veterancy: VeterancyLevel[] | null;
  fight: Fight;
}

/** The rules of a battle that hold for every unit. Null is not known. Shares are in percent, and below 0 for a loss. */
export interface Fight {
  /** So many times in a round of a battle, with so much of its Damage. */
  strikingBack: { times: number; percent: number } | null;
  /** Who has moved so many tiles is not struck back at. */
  charge: { tiles: number; by: Ref[] } | null;
  /** Classes that nobody hits for free when they walk away. */
  slippingAway: Ref[];
  /** More Damage for a hit on another class. A class that is made of two has the bonuses of both. */
  classBonuses: ClassBonus[];
  /** The same from what a Hero wears. */
  gearBonuses: GearBonus[];
  /** Damage for whoever stands higher than its target. */
  higherDamage: number | null;
  /** On a District, a resource deposit or a village. */
  securedDefense: number | null;
  forestDefense: number | null;
  /** In a river, but not on a bridge. */
  riverDefense: number | null;
  /** So many enemies beside a unit take this Defense away, and each further one again. */
  surrounded: { from: number; defense: number } | null;
  /** Damage of a ranged unit with an enemy beside it, and the classes that are ranged. */
  besideEnemy: { damage: number; classes: Ref[] } | null;
  /** For a unit that defends itself instead of attacking. */
  defendingDefense: number | null;
  /** With so much Health left it loses this Damage, and at the end the most. */
  wounded: { health: number; damage: number; most: number } | null;
  /** For every unit of an army that guards and is attacked. */
  guardShield: number | null;
  /** What every unit of a defender loses that retreats, of its highest Health. */
  retreatHealth: number | null;
  /** The same for every unit of an army that has lost its Command Post. */
  commandPostHealth: number | null;
  /** What the file has for a minor faction in the place of that number. */
  minorFactionHealth: number | null;
  /** The word of the game: "five". */
  mostRounds: string | null;
  /** What the game calls a battle before it begins, the best one first. */
  outlooks: string[];
  /** The easiest difficulty first. Absent: as usual. */
  computer: { name: string; yourUnits?: UnitBonus; theirUnits?: UnitBonus }[];
}

export interface ClassBonus {
  percent: number;
  by: Ref[];
  /** The classes that it counts for. None: it counts for Heroes. */
  against: Ref[];
}

export interface GearBonus {
  percent: number;
  item: Ref;
  /** Who alone can wear it. */
  heroClass?: string;
  against: Ref[];
}

export interface VeterancyLevel {
  level: number;
  /** What a unit needs from the level before. */
  experience: number | null;
  healthPercent: number;
  damagePercent: number;
  /** In points. */
  defense: number;
}

/** Its effects are those of every unit of the class. */
export interface UnitClass {
  ref: Ref;
  effects: EffectLine[];
  /** What only its tooltip says. */
  never?: EffectLine[];
}

export interface Unit extends ThingWithFiles {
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
  /** Every way to get it, but for evolving: that is evolvesFrom. */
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
