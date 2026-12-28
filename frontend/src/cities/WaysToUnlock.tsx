import type { Building } from "@/game/cityTypes";
import { HowToGetIt } from "@/game/HowToGetIt";
import type { MajorFaction } from "@/game/types";
import { InspectorSection } from "@/parts/Inspector";
import { sourcesFor } from "./cityList";
import { noWayInWords } from "./words";

interface WaysToUnlockProps {
  building: Building;
  faction?: MajorFaction;
  /** Who builds it, when no City does. */
  builtBy?: string;
}

/** Every way to get a building, for the inspector. */
export function WaysToUnlock({ building, faction, builtBy }: WaysToUnlockProps) {
  const sources = sourcesFor(building, faction);
  if (sources.length > 0) return <HowToGetIt title="Unlocked by" thing={{ sources }} />;
  return (
    <InspectorSection title="Unlocked by">
      <p>{builtBy ?? noWayInWords(building, faction, "Nothing: it is there from the start")}</p>
    </InspectorSection>
  );
}
