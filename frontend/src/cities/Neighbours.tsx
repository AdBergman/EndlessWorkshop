import { useAddress } from "@/app/useAddress";
import type { SearchResult } from "@/game/sentences";
import type { District } from "@/game/cityTypes";
import { Notes } from "@/parts/HowItWorks";
import { TakeAlong } from "@/parts/TakeAlong";
import { Choice } from "@/parts/Toolbar";
import { phone, useMedia } from "@/parts/useMedia";
import { playerOf } from "@/game/buildings/forPlayer";
import { CityFilters } from "./CityFilters";
import { findDistricts } from "./cityList";
import { levelsForOthers } from "./districtRules";
import { LevelsForOthers } from "./LevelsForOthers";
import type { CityListProps } from "./lists";
import { NeighbourGrid, neighboursLabel, OneDistrict } from "./NeighbourGrid";
import { gridOf } from "./whatStandsBeside";
import { allOf } from "./words";
import styles from "./NeighbourGrid.module.css";

interface NeighboursProps extends CityListProps {
  /** Those that the filters leave. */
  result: SearchResult<District>;
}

/** What Districts give each other. The grid has no room on a phone, which shows one District at a time. */
export function Neighbours(props: NeighboursProps) {
  const { answer, tabs, factions, filters, openKey, opened, onOpen, empty, result } = props;
  const { params, adjust } = useAddress();
  const isOneByOne = useMedia(phone);
  const { faction } = filters;
  const { found } = result;
  const all = answer?.districts ?? [];
  const grid = gridOf(found, faction);
  const one = found.find(({ building }) => building.ref.key === params.get("district")) ?? grid.rows[0];
  const untouched = found.filter((district) => !grid.rows.includes(district));
  return (
    <CityFilters
      one="District"
      many="Districts"
      tabs={tabs}
      factions={factions}
      filters={filters}
      has={["era", "faction"]}
      result={answer && { ...result, found: grid.rows }}
      total={all.length}
      countWith={(others) => gridOf(findDistricts(all, others, playerOf(others.faction, all)).found, others.faction).rows.length}
      whole={!isOneByOne && <TakeAlong isShort name="neighbours" table={neighboursLabel} />}
    >
      {isOneByOne && (
        <div className={styles.one}>
          <span aria-hidden="true">What I build</span>
          <Choice
            label="What I build"
            options={found.map(({ building: { ref } }) => ({ value: ref.key, name: ref.name }))}
            value={one?.building.ref.key ?? ""}
            onChange={(key) => adjust({ district: key })}
          />
        </div>
      )}
      {isOneByOne ? (
        <OneDistrict district={one} sides={one ? grid.sidesOf(one) : []} openKey={openKey} opened={opened} onOpen={onOpen} empty={empty} />
      ) : (
        <NeighbourGrid
          grid={grid}
          openKey={openKey}
          opened={opened}
          onOpen={onOpen}
          empty={answer ? "No neighbour changes what these Districts give." : "Loading cities"}
        />
      )}
      <Notes>
        {!isOneByOne && <p>A row says what a District gets from what stands beside it, a column what a District does to those around it.</p>}
        <p>
          {isOneByOne ? "Each" : <strong>In bold</strong>}: every one of them counts. {isOneByOne ? "Without this word" : "Else"} one is enough, and a
          second changes nothing.
        </p>
        {!isOneByOne && untouched.length > 0 && <p>No neighbour gives anything to {allOf(untouched.map(({ building }) => building.ref.name))}.</p>}
        {isOneByOne && one && <LevelsForOthers steps={levelsForOthers(one, found, faction)} />}
      </Notes>
    </CityFilters>
  );
}
