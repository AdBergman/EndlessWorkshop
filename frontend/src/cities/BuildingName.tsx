import { GameText } from "@/game/GameText";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { MajorFaction } from "@/game/types";
import type { Entry } from "./cityList";
import { isLevel2Doubtful, levelsOf } from "./districtRules";
import { OnlyFor } from "./OnlyFor";
import { notForInWords, otherErasInWords, shortLimitOf } from "./words";
import styles from "./BuildingName.module.css";

interface BuildingNameProps {
  entry: Entry;
  factions: MajorFaction[];
  faction?: MajorFaction;
  onOpen: (building: Named) => void;
}

/** The name, and under it what a player has to know before anything else. */
export function BuildingName({ entry: { building, versions, district }, factions, faction, onOpen }: BuildingNameProps) {
  const isAlone = building.onlyFor.length === 1;
  const notes = [
    shortLimitOf(building),
    ...otherErasInWords(building, faction),
    // It has no Era, so the row says at once where it comes from.
    isAlone && building.sources.some(({ way }) => way === "trait") && "From a trait",
    district && building.standsFor && `In place of ${building.standsFor.name}`,
    district && levelsOf(district, faction).length === 0 && "Stays at level 1",
    district && isLevel2Doubtful(district, faction) && "Level 2 not certain",
    notForInWords(building, versions, factions, faction),
  ].filter(Boolean).join(" · ");
  return (
    <div className={styles.name}>
      <NameAndDot thing={building} dot={faction !== undefined} onOpen={onOpen} />
      {district?.placement.map(({ text, byGame }, index) => byGame && text && (
        <small key={index} className={`${styles.note} ${styles.place}`}>
          <GameText text={text} />
        </small>
      ))}
      {((isAlone && !faction) || notes) && (
        <small className={styles.note}>{faction ? notes : <OnlyFor building={building} then={notes} />}</small>
      )}
    </div>
  );
}
