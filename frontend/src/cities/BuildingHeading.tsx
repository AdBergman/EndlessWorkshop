import type { ReactNode } from "react";
import type { MajorFaction } from "@/game/types";
import type { Entry } from "./cityList";
import { OnlyFor } from "./OnlyFor";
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
  const without = notForInWords(building, versions, factions, faction);
  return (
    <div className={styles.heading}>
      <h2>{building.ref.name}</h2>
      <small>
        <OnlyFor building={building} then={whenAndHowMany(entry, faction)} />
      </small>
      {without && <small>{without}</small>}
      {children}
    </div>
  );
}
