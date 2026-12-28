import type { ReactNode } from "react";
import { FactionDot } from "@/game/FactionDot";
import type { MajorFaction } from "@/game/types";
import type { Entry } from "./cityList";
import { notForInWords, whenAndHowMany } from "./words";
import styles from "./CityInspector.module.css";

interface BuildingHeadingProps {
  entry: Entry;
  factions: MajorFaction[];
  faction?: MajorFaction;
  /** The price. */
  children: ReactNode;
}

/** The name, whose it is, and since when. */
export function BuildingHeading({ entry, factions, faction, children }: BuildingHeadingProps) {
  const { building, versions } = entry;
  const only = building.onlyFor.length === 1 ? building.onlyFor[0] : undefined;
  const without = notForInWords(building, versions, factions, faction);
  return (
    <div className={styles.heading}>
      <h2>{building.ref.name}</h2>
      <small>
        {only && (
          <>
            <FactionDot faction={only} />
            Only {only.name} ·{" "}
          </>
        )}
        {whenAndHowMany(entry, faction)}
      </small>
      {without && <small>{without}</small>}
      {children}
    </div>
  );
}
