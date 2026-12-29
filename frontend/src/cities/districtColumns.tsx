import { linesOf, neighbourLinesOf, rowLine } from "@/game/buildings/linesOf";
import { GrowingPrice } from "@/game/GrowingPrice";
import { firstPrice } from "@/game/price";
import type { Column } from "@/parts/DataTable";
import { traitsFor } from "./cityList";
import { columnsOf, givesAnything, noPrice, nothingFor, type ColumnNeeds, type Row } from "./columns";
import { RowLines } from "./RowLines";
import { WhereBuilt } from "./WhereBuilt";
import { traitsOfInWords } from "./words";
import styles from "./columns.module.css";

export function districtColumns({ helps, player, ...needs }: ColumnNeeds): Column<Row>[] {
  const { name, comesWith, era } = columnsOf({ helps, player, ...needs });
  const isAsked = helps !== undefined;
  return [
    name("District"),
    {
      id: "gives",
      title: "Base yield",
      wraps: 155,
      place: "text",
      className: styles.itself,
      cell: ({ entry }) => {
        const lines = entry ? linesOf(entry.building, player, helps) : [];
        const changed = (entry?.district && traitsFor(entry.district, player.faction)?.lines) ?? [];
        return (
          <>
            {(lines.length > 0 || changed.length === 0) && (
              <RowLines lines={lines} isAsked={isAsked} nothing={entry && givesAnything(entry.building) ? nothingFor(player.faction) : undefined} />
            )}
            {changed.length > 0 && (
              <>
                <div className="muted">{traitsOfInWords(player.faction!)}:</div>
                <RowLines lines={changed.map((line) => rowLine(line, helps))} isAsked={isAsked} />
              </>
            )}
            <WhereBuilt district={entry?.district} />
          </>
        );
      },
    },
    {
      id: "neighbours",
      title: "What it gets from neighbors",
      wraps: 190,
      place: "text",
      className: styles.neighbours,
      cell: ({ entry }) =>
        entry?.district && (
          <RowLines
            lines={neighbourLinesOf(entry.district, player, helps)}
            isAsked={isAsked}
            nothing={entry.district.adjacency.length > 0 ? nothingFor(player.faction) : undefined}
          />
        ),
    },
    {
      id: "price",
      title: "Price",
      numeric: true,
      lowestFirst: true,
      wraps: 125,
      place: "text",
      className: `${styles.price} ${styles.growing}`,
      sortValue: ({ entry }) => entry?.building.costs.map((cost) => firstPrice(cost).price)[0],
      cell: ({ entry }) => (entry?.building.costs.length === 0 ? noPrice : entry && <GrowingPrice costs={entry.building.costs} />),
    },
    comesWith,
    era,
  ];
}
