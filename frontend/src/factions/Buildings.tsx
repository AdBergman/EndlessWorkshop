import type { BuildingRow } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { GrowingPrice } from "@/game/GrowingPrice";
import { Names } from "@/game/Names";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { UnitsOnce } from "@/game/UnitsOnce";
import { othersInWords } from "./words";
import styles from "./Buildings.module.css";

interface OpenedProps {
  things: Ref[];
  /** What has no page: only its name is known here. */
  names?: string[];
  buildings: BuildingRow[];
  /** How many other factions there are. */
  others: number;
  /** Where no heading says that it opens them. */
  isSentence?: true;
}

/** What something opens: each building with its price and what it does, and then the names of all other things. */
export function Opened({ things, names = [], buildings, others, isSentence }: OpenedProps) {
  const rows = things.flatMap(({ key }) => buildings.find(({ ref }) => ref.key === key) ?? []);
  const rest = things.filter(({ key }) => !rows.some(({ ref }) => ref.key === key));
  const opens = isSentence && "Opens ";
  return (
    <>
      {rows.map(({ ref, costs, effects, givesUnits, forOthers }) => (
        <div key={ref.key} className={styles.building}>
          {opens}
          <ThingLink thing={ref} />{" "}
          <span className="muted">
            (<GrowingPrice costs={costs} inOneLine />)
          </span>
          {forOthers && <small>{othersInWords(forOthers, others)}</small>}
          {effects.length > 0 && <EffectLines effects={effects} />}
          {givesUnits.map((units) => (
            <p key={units.unit.key}>
              Gives <UnitsOnce {...units} />
            </p>
          ))}
        </div>
      ))}
      {rest.length + names.length > 0 && (
        <p>
          {opens}
          <NamesToo things={rest} names={names} />
        </p>
      )}
    </>
  );
}

/** Links, and then the names that have no page. */
export function NamesToo({ things, names }: { things: Ref[]; names: string[] }) {
  return (
    <>
      <Names things={things} />
      {things.length > 0 && names.length > 0 && ", "}
      {names.join(", ")}
    </>
  );
}
