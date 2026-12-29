import type { Player } from "@/game/buildings/forPlayer";
import { linesOf, neighbourLinesOf, rowLine } from "@/game/buildings/linesOf";
import type { Building, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { GrowingPrice } from "@/game/GrowingPrice";
import { nameOfYield } from "@/game/helpsWith";
import type { Named } from "@/game/named";
import { NoFixedEra } from "@/game/NoFixedEra";
import type { OpenPlan } from "@/game/plan/usePlans";
import { firstPrice, firstPriceInWords } from "@/game/price";
import type { Cost, MajorFaction, YieldKind } from "@/game/types";
import type { Column, Sorting } from "@/parts/DataTable";
import { RowName } from "@/parts/RowName";
import { sortingFrom } from "@/parts/sorted";
import { BuildingName } from "./BuildingName";
import { eraOf, traitsFor, type Entry, type Filters } from "./cityList";
import { ComesWith } from "./ComesWith";
import { builderOf } from "./districtRules";
import { iconOfResource } from "./look";
import { boosterOf } from "./resourceList";
import { RowLines } from "./RowLines";
import { Versions } from "./Versions";
import { oncePer } from "./words";
import styles from "./columns.module.css";

/** A building, or a Resource Booster where somebody asks what gives a yield. */
export interface Row {
  key: string;
  entry?: Entry;
  booster?: Resource;
}

export const rowOf = (entry: Entry): Row => ({ key: entry.building.ref.key, entry });

interface ColumnNeeds {
  factions: MajorFaction[];
  player: Player;
  helps?: YieldKind;
  /** Undefined without a faction, and while there is no plan for it. */
  plan?: OpenPlan;
  onOpen: (thing: Named) => void;
}

/** A price in this stands in a column of its own, because every improvement has one. */
const isIndustry = ({ currency }: Cost) => currency.key === "GameIndustry";
const industryOf = ({ costs }: Building) => costs.find(isIndustry);

/** What a row says of its building, column by column. */
function columnsOf({ factions, player, helps, plan, onOpen }: ColumnNeeds) {
  const { faction } = player;
  const nothing = faction ? `Nothing for the ${faction.name}` : "Nothing";
  const name = (title: string): Column<Row> => ({
    id: "name",
    title,
    className: styles.name,
    sortValue: ({ entry, booster }) => (entry?.building ?? booster)?.ref.name,
    cell: ({ entry, booster }) =>
      entry ? (
        <BuildingName {...{ entry, factions, faction, helps, onOpen }} />
      ) : (
        booster && <RowName name={booster.ref.name} icon={iconOfResource(booster)} onOpen={() => onOpen(booster.ref)} />
      ),
  });
  const gives: Column<Row> = {
    id: "gives",
    title: "Gives",
    wraps: 220,
    place: "text",
    className: styles.gives,
    cell: ({ entry, booster }) => {
      if (booster) return <RowLines lines={linesOf(boosterOf(booster), player, helps)} isAsked={helps !== undefined} nothing={nothing} />;
      const { building, versions, district } = entry!;
      const lines = [...linesOf(building, player, helps), ...(district ? neighbourLinesOf(district, player, helps) : [])];
      return (
        <>
          <RowLines lines={lines} isAsked={helps !== undefined} nothing={nothing} />
          <Versions of={building} versions={versions} />
        </>
      );
    },
  };
  const industry: Column<Row> = {
    id: "industry",
    title: nameOfYield("industry"),
    numeric: true,
    lowestFirst: true,
    place: "value",
    className: styles.industry,
    sortValue: ({ entry }) => {
      const cost = entry && industryOf(entry.building);
      return cost && firstPrice(cost).price;
    },
    cell: ({ entry }) => {
      const cost = entry && industryOf(entry.building);
      if (!cost) return entry?.building.costs.length === 0 && <span className="muted">No price</span>;
      const { from, price } = firstPrice(cost);
      return (
        <>
          {from}
          {price?.toLocaleString("en") ?? "By a rule"}
        </>
      );
    },
  };
  const resources: Column<Row> = {
    id: "resources",
    title: "Resources",
    place: "value",
    className: styles.resources,
    cell: ({ entry }) =>
      entry?.building.costs
        .filter((cost) => !isIndustry(cost))
        .map((cost) => (
          <div key={cost.currency.key}>{cost.amount === undefined ? firstPriceInWords(cost) : <Costs costs={[cost]} isShort />}</div>
        )),
  };
  const comesWith: Column<Row> = {
    id: "with",
    title: "Comes with",
    wraps: 110,
    leavesBelow: 900,
    foldsInto: "name",
    place: "text",
    className: styles.with,
    cell: ({ entry }) =>
      entry && (
        // On a phone the Era says when it comes, and only what has none says how.
        <div className={eraOf(entry, faction) ? styles.hasEra : undefined}>
          <ComesWith building={entry.building} faction={faction} plan={plan} builtBy={entry.district && builderOf(entry.district)} />
        </div>
      ),
  };
  const era: Column<Row> = {
    id: "era",
    title: "Era",
    numeric: true,
    lowestFirst: true,
    place: "value",
    className: styles.era,
    sortValue: ({ entry }) => entry && eraOf(entry, faction),
    cell: ({ entry }) => {
      const first = entry && eraOf(entry, faction);
      if (first) return first;
      return (
        entry && (
          <span className={styles.onlyWide}>
            <NoFixedEra />
          </span>
        )
      );
    },
  };
  const limit: Column<Row> = {
    id: "limit",
    title: "Once per",
    // The details say it too.
    leavesBelow: 861,
    className: styles.limit,
    cell: ({ entry }) => entry && oncePer(entry.building),
  };
  return { name, gives, industry, resources, comesWith, era, limit };
}

export function improvementColumns(needs: ColumnNeeds): Column<Row>[] {
  const { name, gives, industry, resources, comesWith, era, limit } = columnsOf(needs);
  return [name("Improvement"), gives, industry, resources, comesWith, era, limit];
}

export function districtColumns({ helps, player, ...needs }: ColumnNeeds): Column<Row>[] {
  const { name, comesWith, era } = columnsOf({ helps, player, ...needs });
  const isAsked = helps !== undefined;
  return [
    name("District"),
    {
      id: "gives",
      title: "Gives by itself",
      wraps: 155,
      place: "text",
      className: styles.itself,
      cell: ({ entry }) => {
        const lines = entry ? linesOf(entry.building, player, helps) : [];
        const changed = (entry?.district && traitsFor(entry.district, player.faction)?.lines) ?? [];
        return (
          <>
            {(lines.length > 0 || changed.length === 0) && <RowLines lines={lines} isAsked={isAsked} nothing="Nothing by itself" />}
            {changed.length > 0 && (
              <>
                <div className="muted">With the {player.faction?.name}:</div>
                <RowLines lines={changed.map((line) => rowLine(line, helps))} isAsked={isAsked} nothing="" />
              </>
            )}
          </>
        );
      },
    },
    {
      id: "neighbours",
      title: "From its neighbours",
      wraps: 190,
      place: "text",
      className: styles.neighbours,
      cell: ({ entry }) =>
        entry?.district && <RowLines lines={neighbourLinesOf(entry.district, player, helps)} isAsked={isAsked} nothing="Nothing from its neighbours" />,
    },
    {
      id: "price",
      title: "Price",
      lowestFirst: true,
      wraps: 125,
      place: "text",
      className: styles.price,
      sortValue: ({ entry }) => entry?.building.costs.map((cost) => firstPrice(cost).price)[0],
      cell: ({ entry }) => entry && <GrowingPrice costs={entry.building.costs} />,
    },
    comesWith,
    era,
  ];
}

/** By Era. Whoever asks what can be had by an Era finds the newest first, because most of the older ones are built by then. */
export function sortingOf(asked: string | null, columns: Column<Row>[], { era }: Filters): Sorting {
  const sorting = sortingFrom(asked);
  // An old address can ask for a column that is gone.
  return columns.some(({ id, sortValue }) => id === sorting?.column && sortValue) ? sorting! : { column: "era", down: era !== undefined };
}

/** A clearer line over the first row of every Era. */
export function linesBetweenEras(rows: Row[], { column }: Sorting, faction?: MajorFaction) {
  const eraAt = (index: number) => rows[index]?.entry && eraOf(rows[index].entry, faction);
  const first = column === "era" ? rows.filter((_, index) => index > 0 && eraAt(index) !== eraAt(index - 1)).map(({ key }) => key) : [];
  return ({ key }: Row) => (first.includes(key) ? styles.newEra : undefined);
}
