import { useState, type ReactNode } from "react";
import { AbilityName } from "@/game/AbilityName";
import { Answer } from "@/game/Answer";
import { playerOf } from "@/game/buildings/forPlayer";
import { limitInWords } from "@/game/buildings/words";
import type { Building, CitiesAnswer, District } from "@/game/cityTypes";
import { GrowingPrice } from "@/game/GrowingPrice";
import { listed } from "@/game/listed";
import { useAnswer } from "@/game/load";
import type { Named } from "@/game/named";
import type { WorkedOut } from "@/game/plan/plan";
import type { MajorFaction } from "@/game/types";
import type { Combat, Unit, UnitsAnswer } from "@/game/unitTypes";
import { damage, stepInWords } from "@/game/unitWords";
import { DataTable, type Column } from "@/parts/DataTable";
import { RowButton } from "@/parts/RowButton";
import { BuildingLines } from "./BuildingLines";
import { findBuilding } from "./openedBuildings";
import { openedBy, tableOf, type Opened, type OpenedList } from "./planLists";
import type { TechnologyDetailsProps } from "./TechnologyDetails";
import { Fact } from "./Unlocks";
import styles from "./OpenedTable.module.css";

interface OpenedTableProps {
  list: OpenedList;
  plan: WorkedOut;
  /** Undefined while they are on the way, and when they could not be loaded: then the names stand there alone. */
  cities?: CitiesAnswer;
  factions: MajorFaction[];
  /** The open technology. */
  openKey?: string;
  /** Its details, without what its row has said. */
  opened: (said: TechnologyDetailsProps["said"]) => ReactNode;
  onOpen: (technology: Named) => void;
}

/** What a plan opens, in its order, with the values of each. */
export function OpenedTable({ list, ...props }: OpenedTableProps) {
  if (list !== "units") return <Buildings list={list} {...props} />;
  return (
    // Whoever tries again goes on in here or above it.
    <div>
      <Answer
        of="units"
        failed={(tryAgain) => (
          <>
            <p role="alert" className={styles.failed}>
              What the units can do could not be loaded. <button onClick={tryAgain}>Try again</button>
            </p>
            <Units {...props} />
          </>
        )}
      >
        <UnitsWithValues {...props} />
      </Answer>
    </div>
  );
}

const titles: Record<OpenedList, string> = { improvements: "Improvement", districts: "District", units: "Unit" };

type TableProps<Row extends Opened> = Pick<OpenedTableProps, "list" | "openKey" | "opened" | "onOpen"> & {
  rows: Row[];
  columns: Column<Row>[];
  /** Said under the name. */
  of?: (row: Row) => string | undefined;
  units?: UnitsAnswer;
};

/** Every list begins with the name, the Era and the technology. */
function Table<Row extends Opened>({ list, rows, columns, of, units, openKey, opened, onOpen }: TableProps<Row>) {
  // A technology can open several. The details stand under the one that was pressed.
  const [pressed, setPressed] = useState<string>();
  const ofOpen = rows.filter(({ technology }) => technology.ref.key === openKey);
  const marked = ofOpen.find(({ thing }) => thing.key === pressed) ?? ofOpen.at(0);
  const press = ({ thing, technology }: Row) => {
    setPressed(thing.key);
    // From one row to another of the same technology only its place changes.
    if (technology.ref.key !== openKey || thing.key === marked?.thing.key) onOpen(technology.ref);
  };
  const first: Column<Row>[] = [
    {
      id: "name",
      title: titles[list],
      wraps: 130,
      cell: (row) => (
        <div className={styles.thing}>
          <Fact unlock={{ opens: "build", thing: row.thing }} units={units}>
            {of && <small className={styles.of}>{of(row)}</small>}
          </Fact>
        </div>
      ),
    },
    { id: "era", title: "Era", place: "value", share: 0.5, cell: ({ technology }) => technology.era ?? <span className="muted">Quest</span> },
    {
      id: "technology",
      title: "Technology",
      wraps: 120,
      place: "top",
      cell: (row) => (
        <>
          <RowButton className={styles.technology} onClick={() => press(row)}>
            {row.technology.ref.name}
          </RowButton>
          {row.isStarting && <small className={styles.of}>you start with it</small>}
        </>
      ),
    },
  ];
  return (
    <DataTable
      label={tableOf(list, "")}
      columns={[...first, ...columns]}
      rows={rows}
      rowKey={({ thing }) => thing.key}
      hasKeys
      openKey={marked?.thing.key}
      opened={opened(marked && "name")}
      empty={`Nothing in this plan opens ${list === "districts" ? "a District" : list === "units" ? "a unit" : "an improvement"}.`}
    />
  );
}

interface OpenedBuilding extends Opened {
  building?: Building;
  district?: District;
}

function Buildings({ list, plan, cities, factions, ...rest }: OpenedTableProps) {
  const player = playerOf(factions.find(({ key }) => key === plan.faction.key), cities?.districts ?? []);
  const rows = openedBy(plan, list).map((opened): OpenedBuilding => ({ ...opened, ...findBuilding(opened.thing.key, cities) }));
  const whenKnown = (cell: (building: Building, row: OpenedBuilding) => ReactNode) => (row: OpenedBuilding) =>
    row.building && cell(row.building, row);
  const columns: Column<OpenedBuilding>[] = [
    {
      id: "gives",
      title: "What it gives",
      wraps: 240,
      place: "text",
      cell: whenKnown((building, { district }) => <BuildingLines building={building} district={district} player={player} />),
    },
    { id: "limit", title: "How many", wraps: 90, place: "value", cell: whenKnown(limitInWords) },
    { id: "price", title: "Price", wraps: 110, place: "value", cell: whenKnown(pricesOf) },
  ];
  return <Table list={list} rows={rows} columns={columns} {...rest} />;
}

/** One a line. */
const pricesOf = ({ costs }: Building) =>
  costs.length > 1 ? costs.map((cost) => <div key={cost.currency.key}><GrowingPrice costs={[cost]} /></div>) : <GrowingPrice costs={costs} />;

type UnitsProps = Omit<OpenedTableProps, "list" | "cities" | "factions">;

function UnitsWithValues(props: UnitsProps) {
  return <Units {...props} known={useAnswer<UnitsAnswer>("/units")} />;
}

interface OpenedUnit extends Opened {
  unit?: Unit;
}

function Units({ plan, known, ...rest }: UnitsProps & { known?: UnitsAnswer }) {
  const rows = openedBy(plan, "units").map(
    (opened): OpenedUnit => ({ ...opened, unit: known?.units.find(({ ref }) => ref.key === opened.thing.key) }),
  );
  const value = (id: string, title: string, share: number, of: (combat: Combat) => ReactNode): Column<OpenedUnit> => ({
    id,
    title,
    numeric: true,
    place: "value",
    share,
    cell: ({ unit }) => unit?.combat && of(unit.combat),
    unknown: ({ unit }) => (unit && !unit.combat ? "Not known" : undefined),
  });
  const columns: Column<OpenedUnit>[] = [
    { id: "class", title: "Class", leavesBelow: 1000, cell: ({ unit }) => unit?.unitClass.name },
    { id: "tier", title: "Step", wraps: 105, cell: ({ unit }) => unit && stepInWords(unit.tier) },
    value("health", "Health", 1, ({ health }) => health),
    value("defense", "Defense", 1.1, ({ defense }) => defense),
    value("damage", "Damage", 1.2, damage),
    value("move", "Move", 0.8, ({ movement }) => movement),
    {
      id: "upkeep",
      title: "Upkeep",
      numeric: true,
      place: "value",
      cell: ({ unit }) => unit?.upkeep,
      unknown: ({ unit }) => (unit?.upkeep === null ? "Not known" : undefined),
    },
    { id: "abilities", title: "Abilities", wraps: 200, place: "text", cell: ({ unit }) => unit && <Abilities unit={unit} known={known} /> },
  ];
  // Those of a minor faction are only for whom has it.
  const ofOthers = ({ unit }: OpenedUnit) => (unit?.faction?.key === plan.faction.key ? undefined : unit?.faction?.name);
  return <Table list="units" rows={rows} columns={columns} of={ofOthers} units={known} {...rest} />;
}

/** Without those that only repeat the class. What each does shows on pointing at it. */
function Abilities({ unit, known }: { unit: Unit; known?: UnitsAnswer }) {
  const own = unit.abilities.flatMap(({ key }) => known?.abilities.find(({ ref, ofClass }) => ref.key === key && !ofClass) ?? []);
  return listed(own.map(({ ref, effects, never }) => <AbilityName ability={ref} effects={effects} never={never} />));
}
