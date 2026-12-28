import type { BuildingRow } from "@/game/factionTypes";
import { GrowingPrice } from "@/game/GrowingPrice";
import { LinesInRow } from "@/game/LinesInRow";
import { ThingLink } from "@/game/ThingLink";
import type { Ref } from "@/game/types";
import { Names } from "./Names";
import styles from "./Buildings.module.css";

interface OpenedProps {
  things: Ref[];
  buildings: BuildingRow[];
  /** Where no heading says that it opens them. */
  isSentence?: true;
}

/** What something opens: each building with its price and what it does, and then the names of all other things. */
export function Opened({ things, buildings, isSentence }: OpenedProps) {
  const rows = things.flatMap(({ key }) => buildings.find(({ ref }) => ref.key === key) ?? []);
  const others = things.filter(({ key }) => !rows.some(({ ref }) => ref.key === key));
  const opens = isSentence && "Opens ";
  return (
    <>
      {rows.map((building) => (
        <div key={building.ref.key} className={styles.building}>
          {opens}
          <ThingLink thing={building.ref} /> <span className="muted">(<GrowingPrice costs={building.costs} inOneLine />)</span>
          {building.effects.length > 0 && (
            <small>
              <LinesInRow effects={building.effects} />
            </small>
          )}
        </div>
      ))}
      {others.length > 0 && (
        <p>
          {opens}
          <Names things={others} />
        </p>
      )}
    </>
  );
}
