import type { Building } from "@/game/cityTypes";
import { isFor } from "@/game/isFor";
import type { MajorFaction } from "@/game/types";
import { shortLimitOf } from "./words";
import styles from "./CityTable.module.css";

interface NameNotesProps {
  building: Building;
  versions: Building[];
  factions: MajorFaction[];
  faction?: MajorFaction;
}

/** What a player has to know about a building before anything else, under its name. */
export function NameNotes({ building, versions, factions, faction }: NameNotesProps) {
  const hasIt = (one: MajorFaction) => [building, ...versions].some((version) => isFor(version, one));
  // The dot beside the name says it for a building of a single faction.
  const without = (faction ? [faction] : building.onlyFor.length > 1 ? factions : []).filter((one) => !hasIt(one));
  const notFor = without.length > 0 && `Not for ${without.map((one) => one.name).join(", ")}`;
  const notes = [shortLimitOf(building), notFor].filter(Boolean);
  return notes.length > 0 && <small className={styles.note}>{notes.join(" · ")}</small>;
}
