import type { Building } from "@/game/cityTypes";
import { exceptionsOf, theFactions } from "@/game/forWhom";
import { isFor } from "@/game/isFor";
import { listed } from "@/game/listed";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, YieldKind } from "@/game/types";
import { RowName } from "@/parts/RowName";
import type { Entry } from "./cityList";
import { isLevel2Doubtful, levelsOf } from "./districtRules";
import { iconOf } from "./look";
import { OnlyFor } from "./OnlyFor";
import { limitSaid, otherErasInWords } from "./words";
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
export function BuildingName({ entry, factions, faction, helps, onOpen, hasLimits, also = [] }: BuildingNameProps) {
  const { building, district } = entry;
  const notes = [
    building.onlyFor.length === 1 && <OnlyFor building={building} />,
    // Few Districts have a limit of their own.
    district && limitSaid(building) && <span className={hasLimits ? styles.onlyWithoutLimits : undefined}>{limitSaid(building)}</span>,
    notFor(entry, factions, faction),
    ...otherErasInWords(building, faction),
    district && building.standsFor && `In place of ${building.standsFor.name}`,
    district && levelsOf(district, faction).length === 0 && "Level 1 only",
    district && isLevel2Doubtful(district, faction) && "Level 2 not certain",
    ...also,
  ];
  return <RowName name={building.ref.name} icon={iconOf(building, helps)} note={notes} onOpen={() => onOpen(building.ref)} />;
}

/**
 * Who cannot have any version of a building, of all factions or of a chosen one: "Not for the Last Lords". Of what a single one has, the row
 * says that. The details of a District lead to them, those of an improvement do not name them again.
 */
function notFor({ building, versions, district }: Entry, factions: MajorFaction[], faction?: MajorFaction) {
  const canHave = (one: MajorFaction) => [building, ...versions].some((version) => isFor(version, one));
  const asked = faction ? [faction] : factions;
  if (asked.every(canHave) || (!faction && building.onlyFor.length < 2)) return undefined;
  const can = factions.filter(canHave);
  const others = faction ? asked : exceptionsOf(can, factions);
  const [words, who] = others.length > 0 ? ["Not for ", others] : ["Only for ", can];
  if (district) return words + theFactions(who);
  return (
    <>
      {words}
      {listed(
        who.map((one) => (
          <>
            the <ThingLink thing={one} />
          </>
        )),
      )}
    </>
  );
}
