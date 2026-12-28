import type { Combat, VeterancyLevel } from "@/game/unitTypes";

/** Said wherever the values of a level stand. */
export const howLevelsAddUp =
  "The percents of the levels are added up here; the game's data does not say how the game combines and rounds them.";

/**
 * What a unit has in a fight at a level, 0 for one without veterancy. What each level adds counts from the values without veterancy, so all
 * that was gained stands in one sum.
 */
export function atLevel(combat: Combat, level: number, levels: VeterancyLevel[]): Combat {
  const gained = levels.filter((one) => one.level <= level);
  const sum = (gain: (level: VeterancyLevel) => number) => gained.reduce((total, one) => total + gain(one), 0);
  // Without the rests of a calculation with fractions, such as 51.74999.
  const raised = (value: number, percent: number) => Number(((value * (100 + percent)) / 100).toFixed(2));
  const damagePercent = sum((one) => one.damagePercent);
  return {
    ...combat,
    health: raised(combat.health, sum((one) => one.healthPercent)),
    damageMin: raised(combat.damageMin, damagePercent),
    damageMax: raised(combat.damageMax, damagePercent),
    defense: combat.defense + sum((one) => one.defense),
  };
}
