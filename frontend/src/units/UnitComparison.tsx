import { useAddress } from "@/app/useAddress";
import { NotKnown } from "@/game/NotKnown";
import type { Unit } from "@/game/types";
import { Compare, type ComparedValue } from "@/parts/Compare";
import { CombatValue } from "./CombatValue";
import { available, criticalChance, damage, firstPriceInWords } from "./values";

const none = <span className="muted">—</span>;

const values: ComparedValue<Unit>[] = [
  { title: "Faction", cell: (unit) => unit.faction?.name ?? none },
  { title: "Class", cell: (unit) => unit.unitClass.name },
  { title: "Tier", cell: (unit) => unit.tier },
  {
    title: "Health",
    cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.health} />,
    amount: (unit) => unit.combat?.health,
  },
  { title: "Damage", cell: (unit) => <CombatValue unit={unit} of={damage} /> },
  {
    title: "Defense",
    cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.defense} />,
    amount: (unit) => unit.combat?.defense,
  },
  {
    title: "Move",
    cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.movement} />,
    amount: (unit) => unit.combat?.movement,
  },
  { title: "Range", cell: (unit) => unit.range, amount: (unit) => unit.range },
  { title: "Critical", cell: (unit) => <CombatValue unit={unit} of={criticalChance} /> },
  {
    title: "Upkeep in Dust",
    cell: (unit) => unit.upkeep ?? <NotKnown />,
    amount: (unit) => unit.upkeep,
    lessIsBetter: true,
  },
  { title: "Available", cell: (unit) => available(unit) ?? none },
  { title: "First price", cell: (unit) => firstPriceInWords(unit) || none },
  { title: "Evolves from", cell: (unit) => unit.evolvesFrom?.name ?? none },
  { title: "Abilities", cell: (unit) => unit.abilities.map((ability) => ability.name).join(" · ") || none },
];

/** The comparison is open when the address names the units, so it can be shared and Back closes it. */
export function UnitComparison({ units }: { units: Unit[] }) {
  const { params, go, adjust } = useAddress();
  const keys = params.get("compare")?.split(",") ?? [];
  const compared = keys.flatMap((key) => units.find((unit) => unit.ref.key === key) ?? []);
  if (compared.length < 2) return null;
  return (
    <Compare
      title="Compare units"
      things={compared}
      keyOf={(unit) => unit.ref.key}
      nameOf={(unit) => unit.ref.name}
      values={values}
      onBaseline={(key) => adjust({ compare: [key, ...keys.filter((other) => other !== key)].join(",") })}
      onClose={() => go({ compare: null })}
    />
  );
}
