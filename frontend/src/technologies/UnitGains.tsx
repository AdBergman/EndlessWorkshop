import { AbilityName } from "@/game/AbilityName";
import { Answer } from "@/game/Answer";
import { Costs } from "@/game/Costs";
import { useAnswer } from "@/game/load";
import { ThingLink } from "@/game/ThingLink";
import type { Ability, Ref } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import { InspectorList } from "@/parts/Inspector";
import { gainInWords } from "./gain";
import { mostUnits } from "./words";
import styles from "./TechnologyInspector.module.css";

/** The units that others can become now, and what each gains by it. The names stand there before that is loaded. */
export function UnitGains({ units }: { units: Ref[] }) {
  const list = (
    <Answer
      of="units"
      failed={(tryAgain) => (
        <>
          <Forms units={units} />
          <p role="alert">
            What they gain could not be loaded. <button onClick={tryAgain}>Try again</button>
          </p>
        </>
      )}
    >
      <FormsWithGain units={units} />
    </Answer>
  );
  if (units.length <= mostUnits) return list;
  return (
    <details className={styles.folded}>
      <summary>{units.length} units</summary>
      {list}
    </details>
  );
}

function FormsWithGain({ units }: { units: Ref[] }) {
  return <Forms units={units} known={useAnswer<UnitsAnswer>("/units")} />;
}

function Forms({ units, known }: { units: Ref[]; known?: UnitsAnswer }) {
  const find = (key: string | undefined) => known?.units.find((unit) => unit.ref.key === key);
  return (
    <InspectorList>
      {units.map((ref) => {
        const unit = find(ref.key);
        const before = find(unit?.evolvesFrom?.key);
        return (
          <li key={ref.key}>
            <ThingLink thing={ref} />
            {unit && before && (
              <>
                <span className="muted">
                  {" "}
                  from {before.ref.name} · <Costs costs={unit.costs.filter((cost) => cost.purpose === "upgrade")} />
                </span>
                <div>{gainInWords(unit, before)}</div>
                <AbilityChanges unit={unit} before={before} abilities={known?.abilities ?? []} />
              </>
            )}
          </li>
        );
      })}
    </InspectorList>
  );
}

/** "Gains Terror II · Loses Terror I", without those that only repeat the class. */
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
  ].filter(({ some }) => some.length > 0);
  if (changes.length === 0) return null;
  return (
    <div>
      {changes.map(({ title, some }, index) => (
        <span key={title}>
          <span className="muted">
            {index > 0 && " · "}
            {title}{" "}
          </span>
          {some.map(({ ref, effects, never }, place) => (
            <span key={ref.key}>
              {place > 0 && ", "}
              <AbilityName ability={ref} effects={effects} never={never} />
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}
