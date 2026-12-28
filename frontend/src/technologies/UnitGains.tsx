import { AbilityName } from "@/game/AbilityName";
import { Answer } from "@/game/Answer";
import { Costs } from "@/game/Costs";
import { unitClassIcon } from "@/game/icons";
import { listed } from "@/game/listed";
import { useAnswer } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import { Icon } from "@/parts/Icon";
import { gainInWords } from "./gain";
import { mostUnits } from "./words";
import styles from "./TechnologyDetails.module.css";

/** The units that others can become now, and what each gains by it. The names stand there before that is loaded. */
export function UnitGains({ units }: { units: Ref[] }) {
  const list = (
    <Answer
      of="units"
      failed={(tryAgain) => (
        <>
          <Forms units={units} />
          <li role="alert">
            <div>
              What they gain could not be loaded. <button onClick={tryAgain}>Try again</button>
            </div>
          </li>
        </>
      )}
    >
      <FormsWithGain units={units} />
    </Answer>
  );
  if (units.length <= mostUnits) return list;
  return (
    <li>
      <details className={styles.folded}>
        <summary>{units.length} units to specialize into</summary>
        <ul>{list}</ul>
      </details>
    </li>
  );
}

function FormsWithGain({ units }: { units: Ref[] }) {
  return <Forms units={units} known={useAnswer<UnitsAnswer>("/units")} />;
}

function Forms({ units, known }: { units: Ref[]; known?: UnitsAnswer }) {
  const find = (key: string | undefined) => known?.units.find((unit) => unit.ref.key === key);
  return units.map((ref) => {
    const unit = find(ref.key);
    const before = find(unit?.evolvesFrom?.key);
    const icon = unitClassIcon(unit?.unitClass.key ?? "");
    return (
      <li key={ref.key}>
        {icon && <Icon src={icon} className={styles.sign} />}
        <div>
          <h3>
            <ThingLink thing={ref} />
          </h3>{" "}
          {unit && before && (
            <>
              <small>
                out of the {before.ref.name} for <Costs costs={unit.costs.filter((cost) => cost.purpose === "upgrade")} />
              </small>
              <div>{gainInWords(unit, before)}</div>
              <AbilityChanges unit={unit} before={before} abilities={known?.abilities ?? []} />
            </>
          )}
        </div>
      </li>
    );
  });
}

/** "Gains Terror II", and under it "Loses Terror I", without those that only repeat the class. */
function AbilityChanges({ unit, before, abilities }: { unit: Unit; before: Unit; abilities: Ability[] }) {
  const onlyIn = (one: Unit, other: Unit) =>
    one.abilities.flatMap(({ key }) =>
      other.abilities.some((ability) => ability.key === key)
        ? []
        : abilities.filter((ability) => ability.ref.key === key && !ability.ofClass),
    );
  const changes = [
    { title: "Gains", some: onlyIn(unit, before) },
    { title: "Loses", some: onlyIn(before, unit) },
  ];
  return changes.map(
    ({ title, some }) =>
      some.length > 0 && (
        <div key={title}>
          <span className="muted">{title}</span>{" "}
          {listed(some.map(({ ref, effects, never }) => <AbilityName ability={ref} effects={effects} never={never} />))}
        </div>
      ),
  );
}
