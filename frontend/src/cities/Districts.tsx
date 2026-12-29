import { useAddress } from "@/app/useAddress";
import { playerOf } from "@/game/buildings/forPlayer";
import type { District } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import type { SearchResult } from "@/game/sentences";
import { TakeAlong } from "@/game/TakeAlong";
import { DataTable } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Notes } from "@/parts/HowItWorks";
import { sorted } from "@/parts/sorted";
import { phone, useMedia } from "@/parts/useMedia";
import { nameOfYield } from "@/game/helpsWith";
import { CityFilters } from "./CityFilters";
import { addedToMost, asDistrictEntry, eraOf, findDistricts, inOrder, isSaver } from "./cityList";
import { linesBetweenEras, rowOf, sortingOf } from "./columns";
import { districtColumns } from "./districtColumns";
import { HowDistrictsWork } from "./HowDistrictsWork";
import type { CityListProps } from "./lists";
import { takenRows } from "./taken";
import styles from "./Districts.module.css";

interface DistrictsProps extends CityListProps {
  /** What passes the filters. */
  result: SearchResult<District>;
}

export function Districts(props: DistrictsProps) {
  const { answer, tabs, factions, filters, player, plan, openKey, opened, onOpen, empty, result } = props;
  const { params, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const { faction, era, helps } = filters;
  const columns = districtColumns({ factions, player, helps, plan, onOpen });
  const sorting = sortingOf(params.get("sort"), columns, filters);
  const entries = inOrder(result.found.map(asDistrictEntry), filters, player);
  const [savers, others] = [true, false].map((saves) =>
    sorted(entries.filter((entry) => isSaver(entry, filters, player) === saves).map(rowOf), columns, sorting),
  );
  const undated = era ? entries.filter((entry) => eraOf(entry, faction) === undefined).length : 0;
  const saysNeighbours = result.found.some(({ adjacency }) => adjacency.length > 0);
  const added = addedToMost(result.found, faction);
  return (
    <CityFilters
      one="District"
      many="Districts"
      tabs={tabs}
      factions={factions}
      filters={filters}
      has={["helps", "era", "faction"]}
      example="River"
      result={answer && result}
      total={answer?.districts.length ?? 0}
      countWith={(changed) => findDistricts(answer?.districts ?? [], changed, playerOf(changed.faction, answer?.districts ?? [])).found.length}
      whole={<TakeAlong name="districts" table="Districts" rows={() => takenRows([...others, ...savers], "District", player)} />}
    >
      {saysNeighbours && (
        <div className={`${styles.key} ${styles.apart} ${styles.beside}`}>
          <p>The District in the row gets the yield.</p> <p>First: only one such neighbor counts. Each: all count.</p>
        </div>
      )}
      <DataTable
        label="Districts"
        hideTitles={onPhone || undefined}
        columns={columns}
        rows={[...others, ...savers]}
        groups={[
          { id: "districts", rows: others },
          ...(helps && savers.length > 0
            ? [{ id: "saves", heading: <GroupHeading title={`Saves ${nameOfYield(helps)}`} amount={savers.length} />, rows: savers }]
            : []),
        ]}
        rowKey={({ key }) => key}
        rowClass={linesBetweenEras(others, sorting, faction)}
        hasKeys
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={openKey}
        opened={opened}
        empty={empty}
      />
      {(undated > 0 || added.length > 0) && (
        <Notes>
          {undated > 0 && <p>{undated} of these have no fixed Era.</p>}
          {added.map(({ line, amount }, index) => (
            <p key={index}>
              With the {faction?.name}, {amount} of these also give <GameText text={line.text} />.
            </p>
          ))}
        </Notes>
      )}
      {answer && <HowDistrictsWork answer={answer} player={player} onOpen={onOpen} />}
    </CityFilters>
  );
}
