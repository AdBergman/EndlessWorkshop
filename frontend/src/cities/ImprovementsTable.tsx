import type { ReactNode } from "react";
import type { Building, CitiesAnswer, District, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { DataTable, type Column, type RowGroup } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { BuildingName } from "./BuildingName";
import {
  asDistrictEntry,
  asEntries,
  inEras,
  inOrder,
  isSaver,
  needForeignPopulation,
  saversOf,
  type Entry,
  type EntryGroup,
  type Filters,
  type Player,
} from "./cityList";
import { builderOf } from "./districtRules";
import { GroupHeading } from "./GroupHeading";
import { GrowingPrice } from "./GrowingPrice";
import { linesOf, neighbourLinesOf } from "./linesOfRow";
import { boosterOf, findResources } from "./resourceList";
import { ResourceName } from "./ResourceName";
import { RowLines } from "./RowLines";
import { UnlockedBy } from "./UnlockedBy";
import { Versions } from "./Versions";
import { boosterInWords } from "./words";
import styles from "./CityTable.module.css";

interface ImprovementsTableProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  factions: MajorFaction[];
  filters: Filters;
  player: Player;
  plan?: OpenPlan;
  /** What passes the filters. */
  found: Building[];
  /** The Districts that help, where somebody asks what helps. */
  districts: District[];
  openKey?: string;
  /** The inspector stands beside the table, and says what the last column says. */
  isNarrow: boolean;
  onOpen: (building: Named) => void;
  empty: ReactNode;
}

/** Improvements, and also Districts and Resource Boosters where somebody asks what helps. */
interface Row {
  key: string;
  name: ReactNode;
  gives: ReactNode;
  price: ReactNode;
  unlockedBy: ReactNode;
}

export function ImprovementsTable(props: ImprovementsTableProps) {
  const { answer, factions, filters, player, plan, found, districts, openKey, isNarrow, onOpen, empty } = props;
  const { helps, faction, q } = filters;
  const onPhone = useMedia(phone);

  const rowOf = (entry: Entry): Row => {
    const { building, versions, district } = entry;
    return {
      key: building.ref.key,
      name: <BuildingName entry={entry} factions={factions} faction={faction} onOpen={onOpen} />,
      gives: (
        <>
          <RowLines
            name={building.ref.name}
            lines={[...linesOf(building, player, helps), ...(district ? neighbourLinesOf(district, player, helps) : [])]}
            nothing={faction ? `Nothing for the ${faction.name}` : "Nothing"}
            onOpen={() => onOpen(building.ref)}
          />
          <Versions of={building} versions={versions} />
        </>
      ),
      price: (
        <div className={styles.price}>
          {building.costs.length === 0 || district ? <GrowingPrice costs={building.costs} /> : <Costs costs={building.costs} />}
        </div>
      ),
      unlockedBy: <UnlockedBy building={building} faction={faction} plan={plan} builtBy={district && builderOf(district)} />,
    };
  };
  /** What a booster costs is the same for all of them and stands in the heading. */
  const boosterRow = (resource: Resource): Row => ({
    key: resource.ref.key,
    name: <ResourceName resource={resource} onOpen={onOpen} />,
    gives: (
      <RowLines
        name={resource.ref.name}
        lines={linesOf(boosterOf(resource), player, helps)}
        nothing="Nothing"
        onOpen={() => onOpen(resource.ref)}
      />
    ),
    price: null,
    unlockedBy: null,
  });
  const groupOf = ({ id, title, entries }: EntryGroup): RowGroup<Row> => ({
    id,
    heading: <GroupHeading title={title} />,
    rows: entries.map(rowOf),
  });

  const entries = inOrder(asEntries(found), filters, player);
  const districtEntries = inOrder(districts.map(asDistrictEntry), filters, player);
  const boosters = helps ? findResources(answer?.resources ?? [], filters).found : [];
  const groups = [
    ...inEras(entries, filters, player).map(groupOf),
    groupOf({ id: "districts", title: "Districts", entries: districtEntries.filter((entry) => !isSaver(entry, filters, player)) }),
    {
      id: "boosters",
      heading: <GroupHeading title="Resource Boosters" note={answer && boosterInWords(answer.resourceRules)} />,
      rows: boosters.map(boosterRow),
    },
    ...saversOf([...entries, ...districtEntries], filters, player).map(groupOf),
  ].filter((group) => group.rows.length > 0);
  const foreign = answer && !q ? needForeignPopulation(answer.improvements, filters, player) : 0;
  if (foreign > 0) {
    groups.push({ id: "foreign", heading: `${foreign} more need a foreign Population`, rows: [] });
  }

  return (
    <DataTable
      label="Improvements"
      hideTitles={onPhone || undefined}
      columns={isNarrow ? columns.filter(({ id }) => id !== "unlockedBy") : columns}
      rows={groups.flatMap((group) => group.rows)}
      groups={groups}
      rowKey={(row) => row.key}
      openKey={openKey}
      empty={empty}
    />
  );
}

const columns: Column<Row>[] = [
  { id: "name", title: "Improvement", cell: (row) => row.name },
  { id: "gives", title: "Gives", wraps: 240, place: "text", cell: (row) => row.gives },
  { id: "price", title: "Price", wraps: 130, place: "top", cell: (row) => row.price },
  { id: "unlockedBy", title: "Unlocked by", wraps: 130, place: "text", cell: (row) => row.unlockedBy },
];
