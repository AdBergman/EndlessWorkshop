import type { Ability } from "@/game/types";
import type { PathUnit } from "@/game/units/paths";
import type { CsvValue } from "@/parts/csv";
import { withGained, type Gained } from "./veterancy";

/** The rows of the table as a spreadsheet wants them: one value in each cell, and the keys of the game. */
export const takenRows = (units: PathUnit[], level: number, gained: Gained, abilities: Map<string, Ability>): CsvValue[][] => [
  [
    ...["Key", "Unit", "Faction", "Class", "Step", "Specializes from", "Veterancy", "Health", "Lowest Damage", "Highest Damage", "Defense"],
    ...["Critical %", "Range", "Move", "Upkeep", "Era", "Prices", "Abilities", "Keys of the abilities"],
  ],
  ...units.map((unit) => {
    const combat = unit.combat ? withGained(unit.combat, gained) : undefined;
    return [
      ...[unit.ref.key, unit.ref.name, unit.faction?.name, unit.unitClass.name, unit.tier, unit.evolvesFrom?.name, level],
      ...[combat?.health, combat?.damageMin, combat?.damageMax, combat?.defense],
      combat && Number((combat.criticalChance * 100).toFixed(1)),
      ...[unit.range, combat?.movement, unit.upkeep ?? undefined, unit.fromTheStart ? "Start" : unit.era],
      unit.costs
        .map(({ amount, rule, currency, fromEra }) => `${amount ?? rule} ${currency.name}${fromEra ? ` from Era ${fromEra}` : ""}`)
        .join("; "),
      unit.abilities.map(({ key, name }) => abilities.get(key)?.ref.name ?? name).join("; "),
      unit.abilities.map(({ key }) => key).join(" "),
    ];
  }),
];
