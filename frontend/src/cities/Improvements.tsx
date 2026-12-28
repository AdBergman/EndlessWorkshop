import { useAddress } from "@/app/useAddress";
import { playerOf } from "@/game/buildings/forPlayer";
import type { District } from "@/game/cityTypes";
import { nameOfYield } from "@/game/helpsWith";
import type { SearchResult } from "@/game/sentences";
import { DataTable } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained, Notes, Part } from "@/parts/HowItWorks";
import { sorted } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { phone, useMedia } from "@/parts/useMedia";
import { CityFilters } from "./CityFilters";
import { asDistrictEntry, asEntries, eraOf, findImprovements, inOrder, isSaver, needForeignPopulation, type Entry } from "./cityList";
import { improvementColumns, linesBetweenEras, rowOf, sortingOf, type Row } from "./columns";
import type { CityListProps } from "./lists";
import { findResources } from "./resourceList";
import { takenRows } from "./taken";
import { boosterInWords } from "./words";

interface ImprovementsProps extends CityListProps {
  /** What passes the filters. */
  result: SearchResult<Entry>;
  /** The Districts that help, where somebody asks what gives a yield. */
  districts: District[];
}

/** What a City can build, and also the Districts and Resource Boosters where somebody asks what gives a yield. */
export function Improvements(props: ImprovementsProps) {
  const { answer, tabs, factions, filters, player, plan, openKey, opened, onOpen, empty, result, districts } = props;
  const { params, adjust } = useAddress();
  const onPhone = useMedia(phone);
  const { faction, era, helps } = filters;
  const columns = improvementColumns({ factions, player, helps, plan, onOpen });
  const sorting = sortingOf(params.get("sort"), columns, filters);

  const entries = [...result.found, ...districts.map(asDistrictEntry)];
  const savers = entries.filter((entry) => isSaver(entry, filters, player));
  const rowsOf = (some: Entry[]) => sorted(inOrder(some.filter((entry) => !savers.includes(entry)), filters, player).map(rowOf), columns, sorting);
  const improvements = rowsOf(result.found);
  const boosters = helps ? findResources(answer?.resources ?? [], filters).found : [];
  const group = (id: string, title: string, rows: Row[]) => ({ id, heading: <GroupHeading title={title} amount={rows.length} />, rows });
  const groups = [
    { id: "improvements", rows: improvements },
    group("districts", "Districts", rowsOf(districts.map(asDistrictEntry))),
    group("boosters", "Resource Boosters", boosters.map((booster) => ({ key: booster.ref.key, booster }))),
    // What only makes something cheaper stands last.
    group("saves", helps ? `Saves ${nameOfYield(helps)}` : "", inOrder(savers, filters, player).map(rowOf)),
  ].filter(({ rows }) => rows.length > 0);

  const foreign = answer && !filters.q ? needForeignPopulation(answer.improvements, filters, player) : 0;
  const undated = era ? result.found.filter((entry) => eraOf(entry, faction) === undefined).length : 0;
  const boosterRule = answer && boosterInWords(answer.resourceRules);
  return (
    <CityFilters
      one="improvement"
      many="improvements"
      tabs={tabs}
      factions={factions}
      filters={filters}
      has={["helps", "era", "faction", "minor"]}
      example="Extractor"
      result={answer && result}
      total={asEntries(answer?.improvements ?? []).length}
      countWith={(others) => findImprovements(answer?.improvements ?? [], others, playerOf(others.faction, answer?.districts ?? [])).found.length}
      whole={<TakeAlong isShort name="improvements" table="Improvements" rows={() => takenRows(groups.flatMap(({ rows }) => rows), "Improvement", player)} />}
    >
      <DataTable
        label="Improvements"
        hideTitles={onPhone || undefined}
        columns={columns}
        rows={groups.flatMap(({ rows }) => rows)}
        groups={groups}
        rowKey={({ key }) => key}
        rowClass={linesBetweenEras(improvements, sorting, faction)}
        hasKeys
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={openKey}
        opened={opened}
        empty={empty}
      />
      {(foreign > 0 || undated > 0) && (
        <Notes>
          {undated > 0 && <p>{undated} of these have no fixed Era.</p>}
          {foreign > 0 && <p>{foreign} more need a foreign Population.</p>}
        </Notes>
      )}
      {boosters.length > 0 && boosterRule && (
        <Explained id="boosters" title="How Resource Boosters work">
          <Part title="Resource Boosters">
            <p>{boosterRule}</p>
          </Part>
        </Explained>
      )}
    </CityFilters>
  );
}
