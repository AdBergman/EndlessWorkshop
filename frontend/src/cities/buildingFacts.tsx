import type { ReactNode } from "react";
import type { Building } from "@/game/cityTypes";
import { exceptionsOf } from "@/game/forWhom";
import { FirstWays } from "@/game/HowToGetIt";
import { listed } from "@/game/listed";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction } from "@/game/types";
import { eraOf, sourcesFor, type Dated } from "./cityList";
import { InPlan } from "./InPlan";
import { eraInWords, isFromTheStart, oncePer, otherErasInWords } from "./words";

export type Fact = [name: string, value: ReactNode];

interface NeedsProps {
  building: Building;
  faction?: MajorFaction;
  /** Undefined without a faction, and while its technologies are not known. */
  plan?: OpenPlan;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** Every way to get a building. Undefined where the chosen faction has none. */
export function needsOf({ building, faction, plan, builtBy }: NeedsProps): Fact {
  const sources = sourcesFor(building, faction);
  if (sources.length === 0) return ["Needs", builtBy ?? (isFromTheStart(building, faction) && "Nothing: it is there from the start")];
  return [
    "Needs",
    <FirstWays
      key="ways"
      thing={{ sources }}
      sharing={(from) => plan && from.kind === "technology" && <InPlan technology={from} plan={plan} />}
    />,
  ];
}

/** "Only Aspects", "All but Tahuks", each with a link. */
export function forWhomOf({ onlyFor }: Building, factions: MajorFaction[]): Fact {
  const others = exceptionsOf(onlyFor, factions);
  const names = (others.length > 0 ? others : onlyFor).map((one) => <ThingLink key={one.key} thing={one} />);
  if (names.length === 0) return ["For whom", "Every faction"];
  return ["For whom", <>{others.length > 0 ? "All but" : "Only"} {listed(names)}</>];
}

/** "Only Aspects" stands under the name, with its link. */
export const isOnlyForInRow = ({ onlyFor }: Building, rowSays: ReadonlySet<string>) => rowSays.has("name") && onlyFor.length === 1;

/** The Era for the chosen faction. For all of them also who has it in another one. */
export function eraFactOf(dated: Dated, faction?: Named): Fact {
  const others = otherErasInWords(dated.building, faction as MajorFaction | undefined);
  return [
    "Era",
    <>
      {eraInWords(eraOf(dated, faction))}
      {others.map((words) => (
        <div key={words}>{words}</div>
      ))}
    </>,
  ];
}

export const limitOf = (building: Building): Fact => ["Limit", building.limit && `Once per ${oncePer(building)}`];
