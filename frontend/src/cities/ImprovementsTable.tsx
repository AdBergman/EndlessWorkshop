import type { ReactNode } from "react";
import type { Building, CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { nameOfYield } from "@/game/helpsWith";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import { ThingLink } from "@/game/ThingLink";
import type { MajorFaction } from "@/game/types";
import { DataTable, type Column, type RowGroup } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import {
  asEntries,
  findBoosters,
  inEras,
  inOrder,
  needForeignPopulation,
  onlySaves,
  type Entry,
  type EntryGroup,
  type Filters,
  type Player,
} from "./cityList";
import { GroupHeading } from "./GroupHeading";
import { linesOf, rowLine } from "./linesOfRow";
import { NameNotes } from "./NameNotes";
import { RowLines } from "./RowLines";
import { UnlockedBy } from "./UnlockedBy";
import { Versions } from "./Versions";
import styles from "./CityTable.module.css";

interface ImprovementsTableProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  factions: MajorFaction[];
  filters: Filters;
  player: Player;
  /** What passes the filters. */
  found: Building[];
  openKey?: string;
  /** The inspector stands beside the table, and says what the last column says. */
  isNarrow: boolean;
  onOpen: (building: Named) => void;
  empty: ReactNode;
}

/** Improvements, and Resource Boosters where somebody asks what helps. */
interface Row {
  key: string;
  name: ReactNode;
  gives: ReactNode;
  price: ReactNode;
  unlockedBy: ReactNode;
}

export function ImprovementsTable(props: ImprovementsTableProps) {
  const { answer, factions, filters, player, found, openKey, isNarrow, onOpen, empty } = props;
  const { helps, faction, q } = filters;
  const onPhone = useMedia(phone);

  const rowOf = ({ building, versions }: Entry): Row => ({
    key: building.ref.key,
    name: (
      <>
        <NameAndDot thing={building} dot onOpen={onOpen} />
        <NameNotes building={building} versions={versions} factions={factions} faction={faction} />
      </>
    ),
    gives: (
      <>
        <RowLines
          name={building.ref.name}
          lines={linesOf(building, player, helps)}
          nothing={faction ? `Nothing for the ${faction.name}` : "Nothing"}
          onOpen={() => onOpen(building.ref)}
        />
        <Versions of={building} versions={versions} />
      </>
    ),
    price: (
      <div className={styles.price}>
        {building.costs.length > 0 ? <Costs costs={building.costs} /> : <span className="muted">No price</span>}
      </div>
    ),
    unlockedBy: <UnlockedBy building={building} faction={faction} />,
  });
  const groupOf = ({ id, title, entries }: EntryGroup): RowGroup<Row> => ({
    id,
    heading: <GroupHeading title={title} />,
    rows: entries.map(rowOf),
  });

  const entries = inOrder(asEntries(found), filters, player);
  const isSaver = ({ building }: Entry) => helps !== undefined && onlySaves(building, helps, player);
  const groups = inEras(entries.filter((entry) => !isSaver(entry)), filters).map(groupOf);
  const boosters = findBoosters(answer?.resources ?? [], filters);
  if (boosters.length > 0) {
    groups.push({
      id: "boosters",
      heading: <GroupHeading title="Resource Boosters" note={answer?.resourceRules.booster} />,
      rows: boosters.map((resource) => boosterRow(resource, filters)),
    });
  }
  const savers = entries.filter(isSaver);
  if (helps && savers.length > 0) {
    groups.push(groupOf({ id: "saves", title: `Saves ${nameOfYield(helps)}`, entries: savers }));
  }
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

/** What it costs is the same for all of them and stands in the heading. */
function boosterRow({ ref, booster }: Resource, { helps }: Filters): Row {
  return {
    key: ref.key,
    name: <ThingLink thing={ref} />,
    gives: (
      <RowLines name={ref.name} lines={booster.map(({ text }) => rowLine(text, helps))} nothing="Nothing" onOpen={() => undefined} />
    ),
    price: null,
    unlockedBy: null,
  };
}
