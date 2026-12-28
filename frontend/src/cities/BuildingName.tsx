import { GameText } from "@/game/GameText";
import { isFor } from "@/game/isFor";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import type { MajorFaction } from "@/game/types";
import type { Entry } from "./cityList";
import { isLevel2Doubtful, levelsOf } from "./districtRules";
import { shortLimitOf } from "./words";
import styles from "./BuildingName.module.css";

interface BuildingNameProps {
  entry: Entry;
  factions: MajorFaction[];
  faction?: MajorFaction;
  onOpen: (building: Named) => void;
}

/** The name, and under it what a player has to know before anything else. */
export function BuildingName({ entry: { building, versions, district }, factions, faction, onOpen }: BuildingNameProps) {
  const hasIt = (one: MajorFaction) => [building, ...versions].some((version) => isFor(version, one));
  // The dot beside the name says it for a building of a single faction.
  const without = (faction ? [faction] : building.onlyFor.length > 1 ? factions : []).filter((one) => !hasIt(one));
  const notes = [
    shortLimitOf(building),
    district && building.standsFor && `In place of ${building.standsFor.name}`,
    district && levelsOf(district, faction).length === 0 && "Stays at level 1",
    district && isLevel2Doubtful(district, faction) && "Level 2 not certain",
    without.length > 0 && `Not for ${without.map((one) => one.name).join(", ")}`,
  ].filter(Boolean);
  return (
    <div className={styles.name}>
      <NameAndDot thing={building} dot onOpen={onOpen} />
      {district?.placement.map(({ text, byGame }, index) => byGame && text && (
        <small key={index} className={`${styles.note} ${styles.place}`}>
          <GameText text={text} />
        </small>
      ))}
      {notes.length > 0 && <small className={styles.note}>{notes.join(" · ")}</small>}
    </div>
  );
}
