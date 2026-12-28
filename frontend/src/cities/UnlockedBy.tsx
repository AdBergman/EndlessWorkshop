import type { Building } from "@/game/cityTypes";
import { whereInPlan } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import { answerInWords, wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Source } from "@/game/types";
import { sourcesFor } from "./cityList";
import { isFromTheStart } from "./words";
import styles from "./UnlockedBy.module.css";

interface UnlockedByProps {
  building: Building;
  faction?: MajorFaction;
  /** Undefined without a faction, and while its technologies are not known. */
  plan?: OpenPlan;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** What a player needs before a City can build it, in a few words. */
export function UnlockedBy({ building, faction, plan, builtBy }: UnlockedByProps) {
  if (builtBy) return <span className={`muted ${styles.builtBy}`}>{builtBy}</span>;
  const ways = sourcesFor(building, faction);
  if (ways.length === 0) return isFromTheStart(building, faction) && <span className="muted">From the start</span>;
  // Several technologies can have one name, each for its own factions.
  const different = new Map(ways.map((source) => [`${source.way} ${source.from?.name ?? source.name} ${source.answer}`, source]));
  return (
    <div className={styles.ways}>
      <span className={styles.title}>Unlocked by </span>
      {[...different.values()].map((source, index) => (
        <span key={index}>
          {index > 0 && ", "}
          <Way source={source} plan={plan} />
        </span>
      ))}
    </div>
  );
}

/** "Dustlytics · place 8 in your plan", "Ametrine Population", "Quest The Ultimatum, if you answer Yes". */
function Way({ source, plan }: { source: Source; plan?: OpenPlan }) {
  const name = source.from ? <ThingLink thing={source.from} /> : source.name;
  if (source.way === "technology") {
    const where = plan && source.from && whereInPlan(plan, source.from);
    return <>{name}{where && <span className="muted"> · {where}</span>}</>;
  }
  const way = <span className="muted">{wayOf(source)}</span>;
  return source.way === "population" ? <>{name} {way}</> : <>{way} {name}{source.answer && `, ${answerInWords(source)}`}</>;
}
