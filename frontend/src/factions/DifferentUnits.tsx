import { Fragment, type ReactNode } from "react";
import { Costs } from "@/game/Costs";
import type { Both, MajorFactionAnswer, UnitDifference, UnitsCompared } from "@/game/factionTypes";
import { Names } from "@/game/Names";
import type { Cost, Ref } from "@/game/types";
import { differencesInWords, namesOf, numbersInWords } from "./unitDifferences";
import { When } from "./When";
import styles from "./DifferentUnits.module.css";

interface DifferentUnitsProps {
  units: UnitsCompared;
  faction: MajorFactionAnswer;
  other: MajorFactionAnswer;
}

/** One sentence about the units of a version against those of the original, and folded under it a row for each that differs. */
export function DifferentUnits({ units: { different, onlyHere, onlyThere }, faction, other }: DifferentUnitsProps) {
  const missing = [
    onlyHere.length > 0 && `Only the ${faction.ref.name} have the ${namesOf(onlyHere)}.`,
    onlyThere.length > 0 && `Only the ${other.ref.name} have the ${namesOf(onlyThere)}.`,
  ].filter(Boolean);
  if (different.length === 0) return <p className={styles.units}>{["Units of the same name are the same.", ...missing].join(" ")}</p>;
  return (
    <details className={styles.units}>
      <summary>
        <strong>
          {different.length} of {faction.units.length} units differ
        </strong>
        : {differencesInWords(different)}. {missing.join(" ")}
      </summary>
      <table className={styles.pairs} aria-label="Units that differ">
        <thead>
          <tr>
            <th scope="col">Unit</th>
            <th scope="col">{faction.ref.name}</th>
            <th scope="col">{other.ref.name}</th>
          </tr>
        </thead>
        <tbody>
          {different.map((unit) => (
            <tr key={unit.unit.key}>
              <th scope="row">{unit.unit.name}</th>
              <td>
                <Values unit={unit} side="here" faction={faction} />
              </td>
              <td>
                <Values unit={unit} side="there" faction={other} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Only what is not the same on the other side: "300 Health · 30 Defense · you recruit it · 720 Industry in Era 3". */
function Values({ unit, side, faction }: { unit: UnitDifference; side: keyof Both<unknown>; faction: MajorFactionAnswer }) {
  const { comes, origin, costs, abilities } = unit;
  const row = faction.units.find(({ ref }) => ref.name === unit.unit.name);
  const evolvesFrom = origin?.[side].evolvesFrom;
  const values: ReactNode[] = [
    ...numbersInWords(unit, side),
    comes && row && <When unit={row} faction={faction} isElsewhere={side === "there"} />,
    origin && (evolvesFrom ? `from the ${evolvesFrom.name}` : "you recruit it"),
    costs && <Price costs={costs[side]} />,
    abilities && <Abilities own={abilities[side]} others={abilities[side === "here" ? "there" : "here"]} />,
  ].filter(Boolean);
  return values.map((value, index) => (
    <Fragment key={index}>
      {index > 0 && "\u00a0· "}
      {typeof value === "string" ? value.replaceAll(" ", "\u00a0") : value}
    </Fragment>
  ));
}

function Price({ costs }: { costs: Cost[] }) {
  const era = costs.find(({ fromEra }) => fromEra)?.fromEra;
  return costs.length === 0 ? "no price known" : <Costs costs={costs} purpose={era ? `in Era\u00a0${era}` : undefined} />;
}

function Abilities({ own, others }: { own: Ref[]; others: Ref[] }) {
  if (own.length === 0) return `without ${namesOf(others)}`;
  return (
    <>
      has <Names things={own} />
    </>
  );
}
