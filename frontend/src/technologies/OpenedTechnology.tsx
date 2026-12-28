import type { ComponentProps } from "react";
import type { Named } from "@/game/named";
import type { Technology } from "@/game/technologyTypes";
import type { MajorFaction } from "@/game/types";
import { WithoutRow } from "@/game/WithoutRow";
import { Opened } from "@/parts/Opened";
import type { Opened as OpenedThing } from "@/parts/useOpened";
import { TechnologyDetails } from "./TechnologyDetails";

type Details = ComponentProps<typeof TechnologyDetails>;

interface OpenedTechnologyProps extends Pick<Details, "technologies" | "cities" | "plan"> {
  opened: OpenedThing<Technology>;
  factions: MajorFaction[];
  faction?: Named;
  /** What is shown does not stand in the table. */
  outsideFilters?: boolean;
}

/** The details of the open technology, for the table that has its row. */
export function OpenedTechnology({ opened, faction, outsideFilters = false, ...rest }: OpenedTechnologyProps) {
  const { shown, gone, open } = opened;
  return (
    <Opened kind="Technology" opened={opened}>
      {shown && (
        <TechnologyDetails
          technology={shown}
          faction={rest.factions.find(({ key }) => key === faction?.key)}
          outsideFilters={outsideFilters}
          onOpen={({ key }) => open(key)}
          {...rest}
        />
      )}
      {gone && <WithoutRow key={gone} thing={gone} />}
    </Opened>
  );
}
