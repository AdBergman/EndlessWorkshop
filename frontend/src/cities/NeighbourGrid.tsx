import type { ReactNode } from "react";
import type { Adjacency, District } from "@/game/cityTypes";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import { DataTable, type Column } from "@/parts/DataTable";
import { Change } from "./Change";
import { OnlyFor } from "./OnlyFor";
import type { Grid, Side } from "./whatStandsBeside";
import { fromLevelInWords } from "./words";
import styles from "./NeighbourGrid.module.css";

interface TableProps {
  openKey?: string;
  /** The details of the open row. */
  opened: ReactNode;
  onOpen: (district: Named) => void;
  empty: ReactNode;
}

/** Down the side what a player builds, across the top what stands beside it. */
export function NeighbourGrid({ grid, faction, openKey, opened, onOpen, empty }: TableProps & { grid: Grid; faction?: Named }) {
  const { rows, columns, linesAt } = grid;
  const all: Column<District>[] = [
    {
      id: "name",
      title: "What I build",
      cell: ({ building }) => (
        <>
          <NameAndDot thing={building} dot={faction !== undefined} onOpen={onOpen} />
          {!faction && building.onlyFor.length === 1 && (
            <small className={styles.only}>
              <OnlyFor building={building} />
            </small>
          )}
        </>
      ),
    },
    ...columns.map((beside) => ({
      id: beside.id,
      title: beside.name,
      wraps: 60,
      cell: (district: District) => <Changes lines={linesAt(district, beside)} />,
    })),
  ];
  return (
    <DataTable
      label="What Districts get from what stands beside them"
      columns={all}
      rows={rows}
      rowKey={({ building }) => building.ref.key}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** The same for one District, where the grid has no room: its line and its column, side by side. */
export function OneDistrict({ district, sides, openKey, opened, onOpen, empty }: TableProps & { district?: District; sides: Side[] }) {
  const columns: Column<Side>[] = [
    {
      id: "beside",
      title: "Beside it",
      cell: ({ beside }) => {
        const [one, ...others] = beside.districts;
        // Two that count as one lead nowhere.
        return one && others.length === 0 ? (
          <NameAndDot thing={{ ref: one, onlyFor: [] }} dot={false} onOpen={onOpen} />
        ) : (
          beside.name
        );
      },
    },
    { id: "gets", title: "It gets", place: "value", cell: ({ gets }) => <Changes lines={gets} /> },
    {
      id: "gives",
      title: "It gives",
      place: "value",
      wraps: 60,
      cell: ({ gives }) => gives.map(({ line, fromLevel }, index) => <Changes key={index} lines={[line]} fromLevel={fromLevel} />),
    },
  ];
  return (
    <DataTable
      label={`${district?.building.ref.name ?? "A District"} and what stands beside it`}
      columns={columns}
      rows={sides}
      rowKey={({ beside }) => beside.id}
      openKey={sides.find(({ beside: { districts } }) => districts.length === 1 && districts[0].key === openKey)?.beside.id}
      opened={opened}
      empty={district ? "It gets nothing from what stands beside it, and gives nothing to it." : empty}
    />
  );
}

const Changes = ({ lines, fromLevel }: { lines: Adjacency[]; fromLevel?: number }) =>
  lines.map((line, index) => (
    <div key={index} className={`${styles.change} ${(line.amount ?? 0) < 0 ? styles.loss : ""}`}>
      <Change line={line} />
      <span className="muted">
        {line.each && " each"}
        {fromLevelInWords(fromLevel)}
      </span>
    </div>
  ));
