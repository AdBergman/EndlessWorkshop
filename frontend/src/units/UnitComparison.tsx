import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import { Costs } from "@/game/Costs";
import { erasToChoose, readEra } from "@/game/eras";
import { FactionDot } from "@/game/FactionDot";
import { EffectLines } from "@/game/GameText";
import { NotKnown } from "@/game/NotKnown";
import type { Ability } from "@/game/types";
import type { Fight, UnitClass, VeterancyLevel } from "@/game/unitTypes";
import { damage, stepInWords } from "@/game/unitWords";
import { WithStatusWords } from "@/game/WithStatusWords";
import { Compare, type ComparedValue, type SharedValue } from "@/parts/Compare";
import { HowItWorks } from "@/parts/HowItWorks";
import { InspectorList } from "@/parts/Inspector";
import { HowAFightWorks } from "./HowAFightWorks";
import { firstEraOf, wholePrice, type PathUnit } from "./paths";
import { abilitiesOf, noComparison } from "./unitList";
import { AbilityNames, CombatValue, Critical, Price } from "./values";
import { atLevel, howLevelsAddUp } from "./veterancy";
import { eraInWords } from "./words";
import styles from "./UnitComparison.module.css";

interface UnitComparisonProps {
  units: PathUnit[];
  classes: UnitClass[];
  abilities: Map<string, Ability>;
  /** See UnitsAnswer. */
  criticalDamagePercent: number | null;
  /** See UnitsAnswer. */
  veterancy: VeterancyLevel[] | null;
  fight: Fight;
  /** Leaves the comparison for the list of who is good against a class. */
  onAgainst: (word: string) => void;
}

/** The comparison is open when the address names the units, so it can be shared and Back closes it. */
export function UnitComparison({ units, veterancy, ...known }: UnitComparisonProps) {
  const { params, go, adjust } = useAddress();
  const keys = params.get("compare")?.split(",") ?? [];
  const levels = veterancy ?? [];
  const level = levels.find((one) => `${one.level}` === params.get("veterancy"))?.level ?? 0;
  const compared = keys
    .flatMap((key) => units.find((unit) => unit.ref.key === key) ?? [])
    .map((unit) => ({ ...unit, combat: unit.combat && atLevel(unit.combat, level, levels) }));
  if (compared.length < 2) return null;
  // Never the Era of the reader's own game: a link shows the same to everyone.
  const era = readEra(params.get("at")) ?? firstEraOf(...compared);
  return (
    <Compare
      title="Compare units"
      things={compared}
      keyOf={(unit) => unit.ref.key}
      nameOf={(unit) => unit.ref.name}
      about={(unit) => (
        <>
          {unit.faction && (
            <>
              <FactionDot faction={unit.faction} />
              {unit.faction.name}
              <br />
            </>
          )}
          {unit.unitClass.name}
          <br />
          {stepInWords(unit.tier)}
        </>
      )}
      values={[
        ...numbers(known.criticalDamagePercent),
        {
          title: "How a fight works",
          whole: (
            <HowItWorks
              sentence={`${level > 0 ? `${howLevelsAddUp} ` : ""}This does not say who wins: class, ground and striking back are not counted.`}
              title="How a fight works"
            >
              <HowAFightWorks {...known} units={units} />
            </HowItWorks>
          ),
        },
        ...whatTheyDo(compared, known),
        ...getting(era),
      ]}
      onBaseline={(key) => adjust({ compare: [key, ...keys.filter((other) => other !== key)].join(",") })}
      onClose={() => go(noComparison)}
    >
      <div className={styles.switches}>
        {levels.length > 0 && (
          <Switch
            label="Veterancy level"
            values={[0, ...levels.map((one) => one.level)]}
            chosen={level}
            onChoose={(one) => adjust({ veterancy: one > 0 ? `${one}` : null })}
          />
        )}
        <Switch
          label="Prices in Era"
          values={Array.from({ length: erasToChoose }, (_, index) => index + 1)}
          chosen={era}
          onChoose={(one) => adjust({ at: `${one}` })}
        />
      </div>
    </Compare>
  );
}

interface SwitchProps {
  label: string;
  values: number[];
  chosen: number;
  onChoose: (value: number) => void;
}

/** One number for all units that are compared. */
function Switch({ label, values, chosen, onChoose }: SwitchProps) {
  return (
    <div role="group" aria-label={label} className={styles.switch}>
      <span aria-hidden="true">{label}</span>
      {values.map((one) => (
        <button key={one} aria-pressed={one === chosen} onClick={() => onChoose(one)}>
          {one}
        </button>
      ))}
    </div>
  );
}

const none = <span className="muted">None</span>;

const numbers = (criticalDamagePercent: number | null): ComparedValue<PathUnit>[] => [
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
];

/** What all of them do, and what the others do not. The class stands for the abilities that only repeat it. */
function whatTheyDo(
  compared: PathUnit[],
  { classes, abilities }: Pick<UnitComparisonProps, "classes" | "abilities">,
): (ComparedValue<PathUnit> | SharedValue)[] {
  const doneBy = (unit: PathUnit): Ability[] => [
    ...abilitiesOf(unit, abilities).filter((ability) => !ability.ofClass),
    ...classes.filter((one) => one.ref.key === unit.unitClass.key),
  ];
  const isShared = ({ ref }: Ability) => compared.every((unit) => doneBy(unit).some((other) => other.ref.key === ref.key));
  const shared = doneBy(compared[0]).filter(isShared);
  return [
    { title: "Abilities they share", shared: shared.length > 0 ? <AbilityNames abilities={shared} /> : none },
    {
      // Of three units, two can have the same.
      title: compared.length === 2 ? "Only this unit" : "Not shared by all",
      isText: true,
      cell: (unit) => {
        const own = doneBy(unit).filter((ability) => !isShared(ability));
        if (own.length === 0) return none;
        return (
          <WithStatusWords lines={own.flatMap(({ effects }) => effects)}>
            <InspectorList>
              {own.map(({ ref, effects, never }) => (
                <li key={ref.key}>
                  <strong>{ref.name}</strong>
                  <EffectLines effects={effects} never={never} />
                </li>
              ))}
            </InspectorList>
          </WithStatusWords>
        );
      },
    },
  ];
}

const getting = (chosenEra: number): ComparedValue<PathUnit>[] => {
  /** What it costs in the chosen Era, or for a unit that comes later, in the first Era in which it can be had. */
  const inEra = (price: (unit: PathUnit, era: number) => ReactNode) => (unit: PathUnit) => {
    const era = Math.max(chosenEra, firstEraOf(unit));
    return (
      <>
        {price(unit, era)}
        {era > chosenEra && <small> from Era {era}</small>}
      </>
    );
  };
  return [
    { title: "Era", cell: eraInWords },
    { title: "Price, last step", cell: inEra((unit, era) => <Price unit={unit} era={era} />) },
    { title: "Whole path", cell: inEra((unit, era) => <Costs costs={wholePrice(unit.path, era)} />) },
    {
      title: "Upkeep each turn",
      cell: (unit) => (unit.upkeep === null ? <NotKnown /> : `${unit.upkeep} Dust`),
      amount: (unit) => unit.upkeep,
      lessIsBetter: true,
    },
    { title: "Specializes from", cell: (unit) => unit.evolvesFrom?.name ?? none },
  ];
};
