import type { Combat, VeterancyLevel } from "@/game/unitTypes";

/** What a unit has gained at a level: health and damage in percent, defense in points. */
export interface Gained {
  health: number;
  damage: number;
  defense: number;
}

/** Everything up to a level in one sum. Level 0 is a unit without veterancy. */
export function gainedAt(level: number, levels: VeterancyLevel[]): Gained {
  const until = levels.filter((one) => one.level <= level);
  const sum = (of: (level: VeterancyLevel) => number) => until.reduce((total, one) => total + of(one), 0);
  return { health: sum((one) => one.healthPercent), damage: sum((one) => one.damagePercent), defense: sum((one) => one.defense) };
}

/** What a unit has in a fight then. What each level adds counts from the values without veterancy. */
export function withGained(combat: Combat, { health, damage, defense }: Gained): Combat {
  // Without the rests of a calculation with fractions, such as 51.74999.
  const raised = (value: number, percent: number) => Number(((value * (100 + percent)) / 100).toFixed(2));
  return {
    ...combat,
    health: raised(combat.health, health),
    damageMin: raised(combat.damageMin, damage),
    damageMax: raised(combat.damageMax, damage),
    defense: combat.defense + defense,
  };
}

/** Said wherever the values of a level stand. */
export const gainedInWords = (level: number, { health, damage, defense }: Gained) =>
  `Veterancy ${level} adds ${health}% Health, ${damage}% Damage and ${defense} Defense: its levels are added up. How the game rounds is not in its files.`;
