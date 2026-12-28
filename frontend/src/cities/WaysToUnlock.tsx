import type { Building } from "@/game/cityTypes";
import { HowToGetIt } from "@/game/HowToGetIt";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { OpenedSection } from "@/parts/Opened";
import { sourcesFor } from "./cityList";
import { InPlan } from "./InPlan";
import { isFromTheStart } from "./words";

interface WaysToUnlockProps {
  building: Building;
  faction?: MajorFaction;
  /** Undefined without a faction, and while its technologies are not known. */
  plan?: OpenPlan;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** Every way to get a building, for the inspector. */
export function WaysToUnlock({ building, faction, plan, builtBy }: WaysToUnlockProps) {
  const sources = sourcesFor(building, faction);
  if (sources.length > 0) {
    return (
      <HowToGetIt
        title="Unlocked by"
        thing={{ sources }}
        sharing={(from) => plan && from.kind === "technology" && <InPlan technology={from} plan={plan} />}
      />
    );
  }
  if (!builtBy && !isFromTheStart(building, faction)) return null;
  return (
    <OpenedSection title="Unlocked by">
      <p>{builtBy ?? "Nothing: it is there from the start"}</p>
    </OpenedSection>
  );
}
