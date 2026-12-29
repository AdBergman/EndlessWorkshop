import { useAddress } from "@/app/useAddress";
import type { PathUnit } from "@/game/units/paths";
import { thenToCount } from "@/parts/thenToCount";
import { Choice } from "@/parts/Toolbar";
import styles from "./Picking.module.css";
import { factionsOf } from "./unitList";

export const mostCompared = 4;

interface ToCompareProps {
  unit: PathUnit;
  /** What has been chosen before. */
  picked: PathUnit[];
  onPick: (units: PathUnit[]) => void;
  /** Closes the details. The next unit is another row, and this one would stay on the screen when the filters leave it out. */
  onClose: () => void;
}

/** In the details of a unit. Nothing is compared yet, because a player may want a third one. */
export function ToCompare({ unit, picked, onPick, onClose }: ToCompareProps) {
  const others = picked.filter((one) => one !== unit);
  if (others.length < picked.length) return <button onClick={() => onPick(others)}>Remove from comparison</button>;
  if (others.length === mostCompared) return <button disabled>The comparison is full</button>;
  return (
    <button
      onClick={() => {
        onPick([...others, unit]);
        onClose();
      }}
    >
      {others.length === 0 ? "Compare with another unit" : "Add to comparison"}
    </button>
  );
}

/** What to do next, by how many are chosen. */
function nextStep(chosen: number): string {
  if (chosen === 1) return "Open another unit and add it.";
  return chosen === mostCompared ? `${mostCompared} is the most.` : "";
}

/** For who does not see the line of the chosen units come. It is always on the page, because only then a change of it is heard. */
export const PickedAloud = ({ units }: { units: PathUnit[] }) => (
  <p role="status" className="heard">
    {units.length > 0 && `To compare: ${units.map(({ ref }) => ref.name).join(", ")}. ${nextStep(units.length)}`}
  </p>
);

interface PickedProps {
  units: PathUnit[];
  /** All that can be chosen. */
  all: PathUnit[];
  onPick: (units: PathUnit[]) => void;
  onCompare: () => void;
}

/**
 * The units chosen for a comparison, and what to do next. It stays in view over the table, and it stays when the filters change. The other
 * unit is often one of another faction, and that is a filter of the page: who the player is stands in the bar and does not change.
 */
export function Picked({ units, all, onPick, onCompare }: PickedProps) {
  const { params, adjust } = useAddress();
  const factions = factionsOf(all);
  const wanted = factions.find(({ key }) => key === params.get("faction"));
  return (
    <section aria-label="Comparison" className={styles.picked}>
      <span className={styles.compare}>Compare</span>
      <div className={styles.units}>
        {units.map((unit) => (
          <button
            key={unit.ref.key}
            aria-label={`Remove ${unit.ref.name} from comparison`}
            onClick={() => thenToCount(() => onPick(units.filter((other) => other !== unit)))}
          >
            {unit.ref.name} <span className="muted">×</span>
          </button>
        ))}
      </div>
      <span className={`muted ${styles.next}`}>{nextStep(units.length)}</span>
      {units.length > 1 && (
        <button className="main-action" onClick={onCompare}>
          Compare {units.length} units
        </button>
      )}
      {units.length < mostCompared && (
        <span className={styles.from}>
          <span>Show</span>{" "}
          <Choice
            label="Show the units of"
            all="all factions"
            options={factions.map(({ key, name, kind }) => ({ value: key, name, group: kind === "majorFaction" ? undefined : "Minor factions" }))}
            value={wanted?.key ?? ""}
            onChange={(faction) => adjust({ faction })}
          />
        </span>
      )}
    </section>
  );
}
