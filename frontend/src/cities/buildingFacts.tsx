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
import { eraInWords, isFromTheStart, limitSaid, otherErasInWords } from "./words";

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
  if (sources.length === 0) return ["Unlocked by", builtBy ?? (isFromTheStart(building, faction) && "From the start")];
  return [
    "Unlocked by",
    <FirstWays
      key="ways"
      thing={{ sources }}
      sharing={(from) => plan && from.kind === "technology" && <InPlan technology={from} plan={plan} />}
    />,
  ];
}

/** The column "Unlocked by" names every way. Of a single one there is nothing more to say, unless it is a step on the way to something. */
export function isSourceInRow(building: Building, faction: MajorFaction | undefined, rowSays: ReadonlySet<string>): boolean {
  const sources = sourcesFor(building, faction);
  return rowSays.has("with") && sources.length <= 1 && sources.every(({ step, sometimes }) => !step && !sometimes);
}

/** "Aspects", "All but Tahuks", each with a link. */
export function forWhomOf({ onlyFor }: Building, factions: MajorFaction[]): Fact {
  const others = exceptionsOf(onlyFor, factions);
  const names = (others.length > 0 ? others : onlyFor).map((one) => <ThingLink key={one.key} thing={one} />);
  if (names.length === 0) return ["Faction", "All"];
  return ["Faction", <>{others.length > 0 && "All but "}{listed(names)}</>];
}

/** Under the name of an improvement stands who has it, or who does not, with links. Of a chosen faction only what it can have itself. */
export const isForWhomInRow = ({ onlyFor }: Building, versions: Building[], faction: MajorFaction | undefined, rowSays: ReadonlySet<string>) =>
  rowSays.has("name") && (onlyFor.length < 2 || (!faction && versions.length === 0));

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

export const limitOf = (building: Building): Fact => ["Limit", limitSaid(building)];
