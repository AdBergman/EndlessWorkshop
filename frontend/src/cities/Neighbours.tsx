import type { ReactNode } from "react";
import { useAddress } from "@/app/useAddress";
import type { District } from "@/game/cityTypes";
import type { Named } from "@/game/named";
import type { MajorFaction } from "@/game/types";
import { countOf } from "@/parts/countOf";
import { HowItWorks, Part } from "@/parts/HowItWorks";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import type { Filters } from "./cityList";
import { levelsForOthers } from "./districtRules";
import { LevelsForOthers } from "./LevelsForOthers";
import { NeighbourFilters } from "./NeighbourFilters";
import { NeighbourGrid, OneDistrict } from "./NeighbourGrid";
import { gridOf } from "./whatStandsBeside";
import { allOf } from "./words";

interface NeighboursProps {
  /** Undefined while they are on the way. */
  districts?: District[];
  /** Those that the filters leave. */
  found: District[];
  factions: MajorFaction[];
  filters: Filters;
  openKey?: string;
  onOpen: (district: Named) => void;
  /** Instead of the one District on a phone, where the filters leave none. */
  empty: ReactNode;
  /** Puts the table beside the inspector. */
  layout: (table: ReactNode) => ReactNode;
}

/** What Districts give each other. The grid has no room on a phone, which shows one District at a time. */
export function Neighbours({ districts, found, factions, filters, openKey, onOpen, empty, layout }: NeighboursProps) {
  const { params, adjust } = useAddress();
  const isOneByOne = useMedia(phone);
  const { faction } = filters;
  const grid = gridOf(found, faction);
  const one = found.find(({ building }) => building.ref.key === params.get("district")) ?? grid.rows[0];
  const untouched = found.filter((district) => !grid.rows.includes(district));
  return (
    <>
      <NeighbourFilters
        factions={factions}
        filters={filters}
        count={districts && (isOneByOne ? "" : countOf(grid.rows.length, districts.length, "Districts"))}
      >
        {isOneByOne && (
          <Choice
            label="What I build"
            options={found.map(({ building: { ref } }) => ({ value: ref.key, name: ref.name }))}
            value={one?.building.ref.key ?? ""}
            onChange={(key) => adjust({ district: key })}
          />
        )}
      </NeighbourFilters>
      <HowItWorks
        sentence={
          <>
            <strong>each</strong>: every one of them counts
          </>
        }
        title="How neighbours work"
      >
        <Part title="What counts">
          <p>Without "each" one is enough, and a second changes nothing.</p>
          {!isOneByOne && <p>A row says what a District gets from what stands beside it, a column what a District does to those around it.</p>}
        </Part>
        {!isOneByOne && untouched.length > 0 && (
          <Part title="Not in the table">
            <p>No neighbour gives anything to {allOf(untouched.map(({ building }) => building.ref.name))}.</p>
          </Part>
        )}
      </HowItWorks>
      {layout(
        isOneByOne ? (
          <div>
            <OneDistrict district={one} sides={one ? grid.sidesOf(one) : []} onOpen={onOpen} empty={empty} />
            {one && <LevelsForOthers steps={levelsForOthers(one, found, faction)} />}
          </div>
        ) : (
          <NeighbourGrid
            grid={grid}
            faction={faction}
            openKey={openKey}
            onOpen={onOpen}
            empty={districts ? "No neighbour changes what these Districts give." : "Loading cities"}
          />
        ),
      )}
    </>
  );
}
