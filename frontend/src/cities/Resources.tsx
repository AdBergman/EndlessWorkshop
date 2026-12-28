import { useAddress } from "@/app/useAddress";
import type { Player } from "@/game/buildings/forPlayer";
import { linesOf } from "@/game/buildings/linesOf";
import type { Building, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { nameOfYield, pictureOf } from "@/game/helpsWith";
import { textIcon } from "@/game/icons";
import { useExtra } from "@/game/load";
import type { Named } from "@/game/named";
import type { SearchResult } from "@/game/sentences";
import type { YieldKind } from "@/game/types";
import type { Unit, UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type Column } from "@/parts/DataTable";
import { GroupHeading } from "@/parts/GroupHeading";
import { Explained, Part } from "@/parts/HowItWorks";
import { Icon } from "@/parts/Icon";
import { RowName } from "@/parts/RowName";
import { sorted, sortingFrom } from "@/parts/sorted";
import { TakeAlong } from "@/parts/TakeAlong";
import { phone, useMedia } from "@/parts/useMedia";
import { CityFilters } from "./CityFilters";
import type { CityListProps } from "./lists";
import { iconOfResource } from "./look";
import { boosterOf, findResources, paidInWords } from "./resourceList";
import { RowLines } from "./RowLines";
import { boosterInWords, tradingInWords } from "./words";
import styles from "./columns.module.css";

interface ResourcesProps extends CityListProps {
  /** What passes the filters. */
  result: SearchResult<Resource>;
}

export function Resources(props: ResourcesProps) {
  const { answer, tabs, factions, filters, player, openKey, opened, onOpen, empty, result } = props;
  const { params, adjust } = useAddress();
  const onPhone = useMedia(phone);
  // Only they say whose a unit is.
  const units = useExtra<UnitsAnswer>(player.faction && "/units")?.units;
  const buildings = answer ? [...answer.improvements, ...answer.districts.map(({ building }) => building)] : [];
  const columns = resourceColumns({ player, helps: filters.helps, buildings, units, onOpen });
  const asked = sortingFrom(params.get("sort"));
  const sorting = columns.some(({ id, sortValue }) => id === asked?.column && sortValue) ? asked : undefined;
  const groups = [
    { id: "strategic", title: "Strategic" },
    { id: "luxury", title: "Luxury" },
  ]
    .map(({ id, title }) => {
      const rows = sorted(
        result.found.filter((resource) => resource.group === id),
        columns,
        sorting,
      );
      return { id, heading: <GroupHeading title={title} amount={rows.length} />, rows };
    })
    .filter(({ rows }) => rows.length > 0);
  const boosterRule = answer && boosterInWords(answer.resourceRules);
  const trading = answer && tradingInWords(answer.resourceRules);
  return (
    <CityFilters
      one="resource"
      many="resources"
      tabs={tabs}
      factions={factions}
      filters={filters}
      has={["helps"]}
      example="Health"
      result={answer && result}
      total={answer?.resources.length ?? 0}
      countWith={(others) => findResources(answer?.resources ?? [], others).found.length}
      whole={<TakeAlong isShort name="resources" table="Resources" />}
    >
      <DataTable
        label="Resources"
        hideTitles={onPhone || undefined}
        columns={columns}
        rows={groups.flatMap(({ rows }) => rows)}
        groups={groups}
        rowKey={({ ref }) => ref.key}
        hasKeys
        sorting={sorting}
        onSort={(sort) => adjust({ sort })}
        openKey={openKey}
        opened={opened}
        empty={empty}
      />
      {answer && (
        <Explained id="resources" title="How resources work">
          <Part title="Marketplace">
            <p>The price falls as the stock grows and rises with each one bought.</p>
            {trading && <p>{trading}</p>}
          </Part>
          {boosterRule && (
            <Part title="Resource Boosters">
              <p>{boosterRule}</p>
            </Part>
          )}
        </Explained>
      )}
    </CityFilters>
  );
}

interface ColumnNeeds {
  player: Player;
  helps?: YieldKind;
  /** Districts and improvements. */
  buildings: Building[];
  /** Undefined while nobody knows whose the units are. */
  units?: Unit[];
  onOpen: (resource: Named) => void;
}

function resourceColumns({ player, helps, buildings, units, onOpen }: ColumnNeeds): Column<Resource>[] {
  const { faction } = player;
  const dust = textIcon(pictureOf("dust"));
  return [
    {
      id: "name",
      title: "Resource",
      className: styles.name,
      sortValue: ({ ref }) => ref.name,
      cell: (resource) => <RowName name={resource.ref.name} icon={iconOfResource(resource)} onOpen={() => onOpen(resource.ref)} />,
    },
    {
      id: "gives",
      title: "Gives as a Booster",
      wraps: 220,
      place: "text",
      className: styles.booster,
      cell: (resource) =>
        resource.booster.length > 0 && (
          <RowLines
            lines={linesOf(boosterOf(resource), player, helps)}
            isAsked={helps !== undefined}
            nothing={faction ? `Nothing for the ${faction.name}` : "Nothing"}
          />
        ),
    },
    {
      id: "pays",
      title: "Pays for",
      wraps: 130,
      place: "text",
      className: styles.pays,
      cell: (resource) =>
        paidInWords(resource, player, buildings, units).map((words) => <div key={words}>{words}</div>),
    },
    {
      id: "extractor",
      title: "Its Extractor costs",
      wraps: 150,
      place: "text",
      className: styles.extractor,
      cell: ({ extractor }) =>
        extractor && <Costs costs={extractor.costs} />,
    },
    {
      id: "market",
      title: "First price",
      numeric: true,
      lowestFirst: true,
      place: "value",
      className: styles.market,
      sortValue: ({ marketPrice }) => marketPrice?.first,
      cell: ({ marketPrice }) =>
        marketPrice ? (
          <>
            {marketPrice.first.toLocaleString("en")}
            {"\u00a0"}
            {dust && <Icon {...dust} />}
            <span className="heard">{nameOfYield("dust")}</span>
          </>
        ) : (
          <span className="muted">Not known</span>
        ),
    },
  ];
}
