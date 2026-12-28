import type { ReactNode } from "react";
import type { Building } from "@/game/cityTypes";
import { FactionDot } from "@/game/FactionDot";
import type { MajorFaction } from "@/game/types";
import { whenAndHowMany } from "./words";
import styles from "./CityInspector.module.css";

interface BuildingHeadingProps {
  building: Building;
  faction?: MajorFaction;
  /** The price. */
  children: ReactNode;
}

/** The name, whose it is, and since when. */
export function BuildingHeading({ building, faction, children }: BuildingHeadingProps) {
  const only = building.onlyFor.length === 1 ? building.onlyFor[0] : undefined;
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
        {whenAndHowMany(building, faction)}
      </small>
      {children}
    </div>
  );
}
