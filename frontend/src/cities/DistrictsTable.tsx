import type { ReactNode } from "react";
import type { Player } from "@/game/buildings/forPlayer";
import { linesOf, neighbourLinesOf, type RowLine } from "@/game/buildings/linesOf";
import type { District } from "@/game/cityTypes";
import { GrowingPrice } from "@/game/GrowingPrice";
import type { Named } from "@/game/named";
import type { OpenPlan } from "@/game/plan/usePlans";
import type { MajorFaction } from "@/game/types";
import { DataTable, type Column } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { BuildingName } from "./BuildingName";
import { asDistrictEntry, inEras, inOrder, saversOf, type Entry, type Filters } from "./cityList";
import { builderOf } from "./districtRules";
import { GroupHeading } from "@/parts/GroupHeading";
import { RowLines } from "./RowLines";
import { UnlockedBy } from "./UnlockedBy";
import styles from "./CityTable.module.css";

interface DistrictsTableProps {
  factions: MajorFaction[];
  filters: Filters;
  player: Player;
  plan?: OpenPlan;
  /** What passes the filters. */
  found: District[];
  openKey?: string;
  /** The details of the open row. */
  opened: ReactNode;
  onOpen: (building: Named) => void;
  empty: ReactNode;
}

export function DistrictsTable({ factions, filters, player, plan, found, openKey, opened, onOpen, empty }: DistrictsTableProps) {
  const { helps, faction } = filters;
  const onPhone = useMedia(phone);
  const columns: Column<Entry>[] = [
    {
      id: "name",
      title: "District",
      cell: (entry) => <BuildingName entry={entry} factions={factions} faction={faction} onOpen={onOpen} />,
    },
    {
      id: "itself",
      title: "Gives by itself",
      wraps: 165,
      place: "text",
      cell: ({ building }) => (
        <RowLines
          name={building.ref.name}
          lines={linesOf(building, player, helps)}
          nothing="Nothing by itself"
          onOpen={() => onOpen(building.ref)}
        />
      ),
    },
    {
      id: "neighbours",
      title: "From its neighbours",
      wraps: 215,
      place: "text",
      cell: ({ district }) => <Neighbours lines={district ? neighbourLinesOf(district, player, helps) : []} />,
    },
    {
      id: "price",
      title: "Price",
      wraps: 150,
      place: "top",
      cell: ({ building }) => (
        <div className={styles.price}>
          <GrowingPrice costs={building.costs} />
        </div>
      ),
    },
    {
      id: "unlockedBy",
      title: "Unlocked by",
      wraps: 100,
      // The details say it too.
      leavesBelow: 940,
      cell: ({ building, district }) => (
        <UnlockedBy building={building} faction={faction} plan={plan} builtBy={district && builderOf(district)} />
      ),
    },
  ];
  const entries = inOrder(found.map(asDistrictEntry), filters, player);
  const groups = [...inEras(entries, filters, player), ...saversOf(entries, filters, player)];
  return (
    <DataTable
      label="Districts"
      hideTitles={onPhone || undefined}
      columns={columns}
      rows={groups.flatMap((group) => group.entries)}
      groups={groups.map(({ id, title, entries: rows }) => ({ id, heading: <GroupHeading title={title} amount={rows.length} />, rows }))}
      rowKey={({ building }) => building.ref.key}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** One under the other; on a phone one after the other, with their title. */
function Neighbours({ lines }: { lines: RowLine[] }) {
  if (lines.length === 0) return <span className={`muted ${styles.none}`}>None</span>;
  return (
    <div className={styles.neighbours}>
      <span className={`muted ${styles.onPhone}`}>Neighbours: </span>
      {lines
        .toSorted((a, b) => a.rank - b.rank)
        .map(({ content }, index) => (
          <span key={index} className={styles.neighbour}>
            {index > 0 && <span className={`muted ${styles.onPhone}`}> · </span>}
            {content}
          </span>
        ))}
    </div>
  );
}
