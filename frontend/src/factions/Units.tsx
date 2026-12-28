import type { CSSProperties } from "react";
import { PlaceLink } from "@/app/PlaceLink";
import type { MajorFactionAnswer, UnitRow } from "@/game/factionTypes";
import { ThingLink } from "@/game/ThingLink";
import { numberInWords } from "@/game/words";
import { gaugePlace } from "./parts";
import styles from "./Units.module.css";

interface Form {
  unit: UnitRow;
  next: Form[];
}

const columns = ["You recruit", "It can become", "and then"];
const column = (step: number) => columns[Math.min(step, columns.length - 1)];

/** Every unit that is recruited, with what it can become: lists in each other, which a wide window shows as columns. */
export function Units({ faction }: { faction: MajorFactionAnswer }) {
  const forms = formsOf(faction.units);
  const steps = stepsOf(forms);
  return (
    <>
      <p className={`${styles.note} muted`} aria-hidden="true">
        The number is Health.
      </p>
      <div className={styles.units} style={{ "--steps": steps } as CSSProperties}>
        <p className={styles.columns} aria-hidden="true">
          {Array.from({ length: steps }, (_, step) => (
            <span key={step}>{column(step)}</span>
          ))}
        </p>
        <Forms forms={forms} step={0} faction={faction} />
      </div>
    </>
  );
}

/** What each of them becomes comes after it, those from the start first. */
function formsOf(units: UnitRow[], before?: UnitRow): Form[] {
  const isNext = ({ evolvesFrom }: UnitRow) =>
    before ? evolvesFrom?.key === before.ref.key : !units.some(({ ref }) => ref.key === evolvesFrom?.key);
  const when = ({ fromTheStart, era = 99 }: UnitRow) => (fromTheStart ? 0 : era);
  return units
    .filter(isNext)
    .toSorted((a, b) => when(a) - when(b))
    .map((unit) => ({ unit, next: formsOf(units, unit) }));
}

const stepsOf = (forms: Form[]): number => (forms.length === 0 ? 0 : 1 + Math.max(...forms.map(({ next }) => stepsOf(next))));

interface FormsProps {
  forms: Form[];
  step: number;
  /** The class of the form before. */
  before?: string;
  faction: MajorFactionAnswer;
}

function Forms({ forms, step, before, faction }: FormsProps) {
  if (forms.length === 0) return null;
  return (
    <ul aria-label={column(step)}>
      {forms.map(({ unit, next }) => (
        <li key={unit.ref.key}>
          <div className={styles.unit}>
            <strong>
              <ThingLink thing={unit.ref} />
            </strong>{" "}
            <small>
              {unit.unitClass.key !== before && `${unit.unitClass.name} · `}
              {unit.health === null ? (
                "Health not known"
              ) : (
                <>
                  {unit.health}
                  <span className={styles.health}> Health</span>
                </>
              )}
              {" · "}
              <When unit={unit} faction={faction} />
            </small>
          </div>
          <Forms forms={next} step={step + 1} before={unit.unitClass.key} faction={faction} />
        </li>
      ))}
    </ul>
  );
}

/** From when on it can be had: "from the start", "Era 2, and one at the start", or the step of a gauge that opens it. */
function When({ unit: { ref, fromTheStart, era }, faction: { startsWith, gauges } }: { unit: UnitRow; faction: MajorFactionAnswer }) {
  if (fromTheStart) return "from the start";
  const atTheStart = startsWith.filter(({ key }) => key === ref.key).length;
  const andAtTheStart = atTheStart > 0 && `, and ${atTheStart === 1 ? "one" : atTheStart} at the start`;
  if (era) {
    return (
      <>
        Era {era}
        {andAtTheStart}
      </>
    );
  }
  const [step] = gauges.flatMap(({ name, unit, steps }, index) =>
    steps
      .filter(({ opens }) => opens.some(({ key }) => key === ref.key))
      .map(({ at }) => ({ place: gaugePlace(index), words: `${name}, ${numberInWords(at)}${unit ? ` ${unit}` : ""}` })),
  );
  return (
    <>
      {step ? <PlaceLink id={step.place}>{step.words}</PlaceLink> : "no fixed Era"}
      {andAtTheStart}
    </>
  );
}
