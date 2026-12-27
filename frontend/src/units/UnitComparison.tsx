import { useAddress } from "@/app/useAddress";
import { readEra } from "@/game/eras";
import { Compare, type ComparedValue } from "@/parts/Compare";
import type { PathUnit } from "./paths";
import { CombatValue, Critical, Price, Upkeep } from "./values";
import { damage, eraInWords, stepInWords } from "./words";

const none = <span className="muted">—</span>;

const values = (era: number | undefined, criticalDamagePercent: number | null): ComparedValue<PathUnit>[] => [
  { title: "Faction", cell: (unit) => unit.faction?.name ?? none },
  { title: "Class", cell: (unit) => unit.unitClass.name },
  { title: "Step", cell: (unit) => stepInWords(unit.tier) },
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
    title: "Critical",
    cell: (unit) => <CombatValue unit={unit} of={(combat) => <Critical combat={combat} percent={criticalDamagePercent} />} />,
  },
  { title: "Range", cell: (unit) => unit.range, amount: (unit) => unit.range },
  {
    title: "Move",
    cell: (unit) => <CombatValue unit={unit} of={(combat) => combat.movement} />,
    amount: (unit) => unit.combat?.movement,
  },
  { title: "Era", cell: eraInWords },
  { title: "Price", cell: (unit) => <Price unit={unit} era={era} /> },
  { title: "Upkeep", cell: (unit) => <Upkeep unit={unit} />, amount: (unit) => unit.upkeep, lessIsBetter: true },
  { title: "Specializes from", cell: (unit) => unit.evolvesFrom?.name ?? none },
  { title: "Abilities", cell: (unit) => unit.abilities.map((ability) => ability.name).join(" · ") || none },
];

/** The comparison is open when the address names the units, so it can be shared and Back closes it. */
export function UnitComparison({ units, criticalDamagePercent }: { units: PathUnit[]; criticalDamagePercent: number | null }) {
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
      values={values(readEra(params.get("era")), criticalDamagePercent)}
      onBaseline={(key) => adjust({ compare: [key, ...keys.filter((other) => other !== key)].join(",") })}
      onClose={() => go({ compare: null })}
    />
  );
}
