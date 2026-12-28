import type { Building } from "@/game/cityTypes";
import { whereInPlan } from "@/game/plan/planWords";
import type { OpenPlan } from "@/game/plan/usePlans";
import { answerInWords, wayOf } from "@/game/sources";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction, Source } from "@/game/types";
import { capitalized } from "@/parts/capitalized";
import { sourcesFor } from "./cityList";
import { isFromTheStart } from "./words";

interface ComesWithProps {
  building: Building;
  faction?: MajorFaction;
  /** Undefined without a faction, and while its technologies are not known. */
  plan?: OpenPlan;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** What a player needs before a City can build it, one way a line. The details say all of it. */
export function ComesWith({ building, faction, plan, builtBy }: ComesWithProps) {
  if (builtBy) return builtBy;
  const ways = sourcesFor(building, faction);
  if (ways.length === 0) return isFromTheStart(building, faction) && "From the start";
  // Several technologies can have one name, each for its own factions.
  const different = new Map(ways.map((source) => [`${source.way} ${source.from?.name ?? source.name} ${source.answer}`, source]));
  return [...different.values()].map((source, index) => (
    <div key={index}>
      <Way source={source} plan={plan} />
    </div>
  ));
}

/** "Dustlytics", "Ametrine Population", "Quest The Ultimatum, if you answer Yes". */
function Way({ source, plan }: { source: Source; plan?: OpenPlan }) {
  const name = source.from ? <ThingLink thing={source.from} /> : source.name;
  if (source.way === "technology") {
    const where = plan && source.from && whereInPlan(plan, source.from);
    return (
      <>
        {name}
        {where && (
          <div>
            <small>{capitalized(where)}</small>
          </div>
        )}
      </>
    );
  }
  if (source.way === "population") return <>{name} {wayOf(source)}</>;
  return <>{wayOf(source)} {name}{source.answer && `, ${answerInWords(source)}`}</>;
}
