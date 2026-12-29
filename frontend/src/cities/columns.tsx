import type { Player } from "@/game/buildings/forPlayer";
import { linesOf, neighbourLinesOf } from "@/game/buildings/linesOf";
import type { Building, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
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
import { eraOf, type Entry, type Filters } from "./cityList";
import { ComesWith } from "./ComesWith";
import { builderInShort } from "./districtRules";
import { iconOfResource } from "./look";
import { boosterOf } from "./resourceList";
import { RowLines } from "./RowLines";
import { Versions } from "./Versions";
import { WhereBuilt } from "./WhereBuilt";
import { limitSaid } from "./words";
import styles from "./columns.module.css";

/** A building, or a Resource Booster where somebody asks what gives a yield. */
export interface Row {
  key: string;
  entry?: Entry;
  booster?: Resource;
}

export const rowOf = (entry: Entry): Row => ({ key: entry.building.ref.key, entry });

export interface ColumnNeeds {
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

/** Where there is something, but not for the faction. Without one a dash is enough. */
export const nothingFor = (faction?: MajorFaction) => faction && `Nothing for the ${faction.name}`;

export const givesAnything = ({ effects, givesUnits }: Building) => effects.length + givesUnits.length > 0;

/** On a phone nothing stands there. */
export const noPrice = <span className={`muted ${styles.onlyWide}`}>–</span>;

/** What a row says of its building, column by column. */
export function columnsOf({ factions, player, helps, plan, onOpen }: ColumnNeeds) {
  const { faction } = player;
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
    title: "Effect",
    wraps: 220,
    place: "text",
    className: styles.gives,
    cell: ({ entry, booster }) => {
      if (booster) return <RowLines lines={linesOf(boosterOf(booster), player, helps)} isAsked={helps !== undefined} nothing={nothingFor(faction)} />;
      const { building, versions, district } = entry!;
      const lines = [...linesOf(building, player, helps), ...(district ? neighbourLinesOf(district, player, helps) : [])];
      return (
        <>
          <RowLines lines={lines} isAsked={helps !== undefined} nothing={givesAnything(building) || district ? nothingFor(faction) : undefined} />
          <Versions of={building} versions={versions} />
          <WhereBuilt district={district} />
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
      if (!cost) return entry?.building.costs.length === 0 && noPrice;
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
    title: "Unlocked by",
    wraps: 110,
    leavesBelow: 900,
    foldsInto: "name",
    place: "text",
    className: styles.with,
    cell({ entry }) {
      if (!entry) return undefined;
      const builtBy = entry.district && builderInShort(entry.district).who;
      return (
        // On a phone the Era says when it comes, and only what has none, or what no City builds, says how.
        <div className={eraOf(entry, faction) && !builtBy ? styles.hasEra : undefined}>
          <ComesWith building={entry.building} faction={faction} plan={plan} builtBy={builtBy} />
        </div>
      );
    },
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
    title: "Limit",
    // The details say it too.
    leavesBelow: 861,
    className: styles.limit,
    // Most rows have this one, so the others stand out.
    cell: ({ entry }) => entry && <span className={entry.building.limit === "onePerCity" ? "muted" : undefined}>{limitSaid(entry.building)}</span>,
  };
  return { name, gives, industry, resources, comesWith, era, limit };
}

export function improvementColumns(needs: ColumnNeeds): Column<Row>[] {
  const { name, gives, industry, resources, comesWith, era, limit } = columnsOf(needs);
  return [name("Improvement"), gives, industry, resources, comesWith, era, limit];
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
