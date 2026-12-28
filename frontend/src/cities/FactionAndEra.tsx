import { useAddress } from "@/app/useAddress";
import { erasToChoose } from "@/game/eras";
import type { MajorFaction } from "@/game/types";
import { Choice } from "@/parts/Toolbar";
import type { Filters } from "./cityList";

interface FactionAndEraProps {
  factions: MajorFaction[];
  filters: Filters;
}

/** For whom the lists are, and what can be had by when. */
export function FactionAndEra({ factions, filters: { faction, era } }: FactionAndEraProps) {
  const { adjust } = useAddress();
  return (
    <>
      <Choice
        label="Faction"
        all="All factions"
        options={factions.map(({ key, name }) => ({ value: key, name }))}
        value={faction?.key ?? ""}
        onChange={(key) => adjust({ faction: key })}
      />
      <Choice
        label="Era"
        all="All Eras"
        options={Array.from({ length: erasToChoose }, (_, index) => ({ value: `${index + 1}`, name: `By Era ${index + 1}` }))}
        value={era ? `${era}` : ""}
        onChange={(chosen) => adjust({ era: chosen })}
      />
    </>
  );
}
