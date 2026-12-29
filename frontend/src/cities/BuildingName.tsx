import type { Named } from "@/game/named";
import type { MajorFaction, YieldKind } from "@/game/types";
import { RowName } from "@/parts/RowName";
import type { Entry } from "./cityList";
import { isLevel2Doubtful, levelsOf } from "./districtRules";
import { iconOf } from "./look";
import { OnlyFor } from "./OnlyFor";
import { limitSaid, notForInWords, otherErasInWords } from "./words";
import styles from "./columns.module.css";

interface BuildingNameProps {
  entry: Entry;
  factions: MajorFaction[];
  faction?: MajorFaction;
  helps?: YieldKind;
  onOpen: (building: Named) => void;
  /** The table has a column for the limit, which only a phone leaves out. */
  hasLimits?: boolean;
  /** Under the rest, such as the trait that it owes something to. */
  also?: string[];
}

/** The picture and the name, and under it what a player has to know before anything else, one fact a line. */
export function BuildingName({ entry: { building, versions, district }, factions, faction, helps, onOpen, hasLimits, also = [] }: BuildingNameProps) {
  const notes = [
    building.onlyFor.length === 1 && <OnlyFor building={building} />,
    // Few Districts have a limit of their own.
    district && limitSaid(building) && <span className={hasLimits ? styles.onlyWithoutLimits : undefined}>{limitSaid(building)}</span>,
    notForInWords(building, versions, factions, faction),
    ...otherErasInWords(building, faction),
    district && building.standsFor && `In place of ${building.standsFor.name}`,
    district && levelsOf(district, faction).length === 0 && "Level 1 only",
    district && isLevel2Doubtful(district, faction) && "Level 2 not certain",
    ...also,
  ];
  return <RowName name={building.ref.name} icon={iconOf(building, helps)} note={notes} onOpen={() => onOpen(building.ref)} />;
}
