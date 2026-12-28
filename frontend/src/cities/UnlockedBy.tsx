import type { Building } from "@/game/cityTypes";
import { wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Source } from "@/game/types";
import { sourcesFor } from "./cityList";
import { noWayInWords } from "./words";
import styles from "./UnlockedBy.module.css";

interface UnlockedByProps {
  building: Building;
  faction?: MajorFaction;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** What a player needs before a City can build it, in a few words. */
export function UnlockedBy({ building, faction, builtBy }: UnlockedByProps) {
  if (builtBy) return <span className={`muted ${styles.builtBy}`}>{builtBy}</span>;
  const ways = sourcesFor(building, faction);
  if (ways.length === 0) return <span className="muted">{noWayInWords(building, faction, "From the start")}</span>;
  // Several technologies can have one name, each for its own factions.
  const different = new Map(ways.map((source) => [`${source.way} ${source.from?.name ?? source.name}`, source]));
  return (
    <div className={styles.ways}>
      <span className={styles.title}>Unlocked by </span>
      {[...different.values()].map((source, index) => (
        <span key={index}>
          {index > 0 && ", "}
          <Way source={source} />
        </span>
      ))}
    </div>
  );
}

/** "Dustlytics", "Ametrine Population", "Quest The Ultimatum". */
function Way({ source }: { source: Source }) {
  const name = source.from ? <ThingLink thing={source.from} /> : source.name;
  if (source.way === "technology") return name;
  const way = <span className="muted">{wayOf(source)}</span>;
  return source.way === "population" ? <>{name} {way}</> : <>{way} {name}</>;
}
