import type { ReactNode } from "react";
import type { BuildingRow, TechnologyRow } from "@/game/factionTypes";
import { EffectLines } from "@/game/GameText";
import { GiftName } from "@/game/GiftName";
import { LinesInRow } from "@/game/LinesInRow";
import { NotKnown } from "@/game/NotKnown";
import { ThingLink } from "@/game/ThingLink";
import { UnitsOnce } from "@/game/UnitsOnce";
import type { Ref } from "@/game/types";
import { NamesToo } from "./NamesToo";
import styles from "./ShortLists.module.css";

/*
 * What a technology opens and what a building does, as Compare and the page of a faction say it. Prices, and what has to come first, stand on
 * Tech and on Cities.
 */

interface ShortListProps<Row extends { era?: number }> {
  rows: Row[];
  /** Beside its name. Undefined: it does not come with an Era. Absent: the Era stands above the list. */
  eraOf?: (row: Row) => number | undefined;
  /** Small lines under a name, for what no other page says. */
  noteOf?: (row: Row) => ReactNode;
  /** Beside each other as far as there is room. */
  isInColumns?: true;
}

/** By their Era, and last what has none. */
export const byEra = <Row,>(rows: Row[], eraOf: (row: Row) => number | undefined) => {
  const last = (row: Row) => eraOf(row) ?? Number.MAX_VALUE;
  return rows.toSorted((a, b) => last(a) - last(b));
};

const Name = ({ thing, era }: { thing: Ref; era?: number }) => (
  <>
    <strong>
      <ThingLink thing={thing} />
    </strong>
    {era !== undefined && <span className="muted"> Era {era}</span>}
  </>
);

const classOf = (isInColumns?: true) => (isInColumns ? `${styles.list} ${styles.columns}` : styles.list);

export const TechnologyList = ({ rows, eraOf, noteOf, isInColumns }: ShortListProps<TechnologyRow>) => (
  <ul className={classOf(isInColumns)}>
    {rows.map((technology) => {
      const { ref, opens, opensToo, effects, gives } = technology;
      return (
        <li key={ref.key}>
          <Name thing={ref} era={eraOf?.(technology)} />
          {noteOf?.(technology)}
          {opens.length + opensToo.length > 0 && (
            <div>
              Unlocks <NamesToo things={opens} names={opensToo} />
            </div>
          )}
          {effects.length > 0 && <EffectLines effects={effects} />}
          {gives.map((gift, index) => (
            <div key={index}>
              <GiftName gift={gift} />
            </div>
          ))}
          {opens.length + opensToo.length + effects.length + gives.length === 0 && (
            <div>
              <NotKnown />
            </div>
          )}
        </li>
      );
    })}
  </ul>
);

export const BuildingList = ({ rows, eraOf, noteOf, isInColumns }: ShortListProps<BuildingRow>) => (
  <ul className={classOf(isInColumns)}>
    {rows.map((building) => {
      const { ref, effects, givesUnits } = building;
      return (
        <li key={ref.key}>
          <Name thing={ref} era={eraOf?.(building)} />
          {noteOf?.(building)}
          <LinesInRow effects={effects} />
          {givesUnits.map((units) => (
            <div key={units.unit.key}>
              Gives <UnitsOnce {...units} />
            </div>
          ))}
          {effects.length + givesUnits.length === 0 && (
            <div>
              <NotKnown />
            </div>
          )}
        </li>
      );
    })}
  </ul>
);
