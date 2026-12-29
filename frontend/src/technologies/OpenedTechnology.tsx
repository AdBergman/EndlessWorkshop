import type { Named } from "@/game/named";
import { useExtra } from "@/game/load";
import { Opened } from "@/game/Opened";
import { hasMore, TechnologyDetails, type TechnologyDetailsProps } from "@/game/technologies/TechnologyDetails";
import { isStartingFor } from "@/game/technologies/words";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import type { UnitsAnswer } from "@/game/unitTypes";
import { WithoutRow } from "@/game/WithoutRow";
import type { Opened as OpenedThing } from "@/parts/useOpened";
import { useHowResearchWorks } from "./HowResearchWorks";

interface OpenedTechnologyProps extends Pick<TechnologyDetailsProps, "technologies" | "cities" | "said" | "note"> {
  opened: OpenedThing<Technology>;
  factions: MajorFaction[];
  faction?: Named;
}

/** The details of the open technology, for the table that has its row. */
export function OpenedTechnology({ opened, faction: named, ...rest }: OpenedTechnologyProps) {
  const { shown, gone, open } = opened;
  const units = useExtra<UnitsAnswer>(shown && "/units");
  const explained = useHowResearchWorks();
  const faction = rest.factions.find(({ key }) => key === named?.key);
  return (
    <Opened kind="Technology" opened={opened} inPlaces={shown && hasMore({ technology: shown, faction, ...rest }) ? 3 : 2}>
      {shown && (
        <TechnologyDetails
          technology={shown}
          units={units}
          faction={faction}
          explained={explained}
          isStarting={faction && isStartingFor(shown, faction)}
          onOpen={({ key }) => open(key)}
          {...rest}
        />
      )}
      {gone && <WithoutRow key={gone} thing={gone} />}
    </Opened>
  );
}
