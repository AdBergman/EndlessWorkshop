import type { ReactNode } from "react";
import type { Adjacency, District } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { nameOfYield, pictureOf } from "@/game/helpsWith";
import { textIcon } from "@/game/icons";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import { signed } from "@/game/words";
import { DataTable, type Column } from "@/parts/DataTable";
import { Icon } from "@/parts/Icon";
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

/** The label of the grid. */
export const neighboursLabel = "Adjacency";

/** Down the side what a player builds, across the top what stands beside it. */
export function NeighbourGrid({ grid, openKey, opened, onOpen, empty }: TableProps & { grid: Grid }) {
  const { rows, columns, linesAt } = grid;
  const all: Column<District>[] = [
    {
      id: "name",
      title: "District",
      className: `${styles.building} ${styles.head}`,
      cell: ({ building }) => <NameAndDot thing={building} dot onOpen={onOpen} />,
    },
    ...columns.map((beside) => ({
      id: beside.id,
      title: beside.name,
      numeric: true as const,
      // So that every name takes two lines, not three.
      wraps: Math.max(60, Math.round(beside.name.length * 3.8)),
      place: "text" as const,
      className: `${styles.beside} ${styles.head}`,
      cell: (district: District) => <Changes lines={linesAt(district, beside)} />,
    })),
  ];
  return (
    <DataTable
      label={neighboursLabel}
      columns={all}
      rows={rows}
      rowKey={({ building }) => building.ref.key}
      hasKeys
      roomForKeys={1600}
      openKey={openKey}
      opened={opened}
      empty={empty}
    />
  );
}

/** The same for one District, where the grid has no room: its line and its column, side by side. */
export function OneDistrict({ district, sides, openKey, opened, onOpen, empty }: TableProps & { district?: District; sides: Side[] }) {
  const name = district?.building.ref.name ?? "a District";
  const columns: Column<Side>[] = [
    {
      id: "beside",
      title: "Neighbor",
      className: styles.neighbor,
      cell: ({ beside }) => {
        const [one, ...others] = beside.districts;
        // Two that count as one lead nowhere.
        return one && others.length === 0 ? (
          <NameAndDot thing={{ ref: one, onlyFor: [] }} dot={false} onOpen={onOpen} />
        ) : (
          <span className={styles.name}>{beside.name}</span>
        );
      },
    },
    {
      id: "gets",
      title: `Effect on ${name}`,
      place: "value",
      className: styles.values,
      cell: ({ gets }) => <Changes lines={gets} saysEach />,
    },
    {
      id: "gives",
      title: "Effect on neighbor",
      place: "value",
      className: styles.values,
      wraps: 60,
      cell: ({ gives }) => gives.map(({ line, fromLevel }, index) => <Changes key={index} lines={[line]} fromLevel={fromLevel} saysEach />),
    },
  ];
  return (
    <DataTable
      label={`Adjacency of ${name}`}
      columns={columns}
      rows={sides}
      rowKey={({ beside }) => beside.id}
      openKey={sides.find(({ beside: { districts } }) => districts.length === 1 && districts[0].key === openKey)?.beside.id}
      opened={opened}
      empty={district ? "No adjacency" : empty}
    />
  );
}

interface ChangesProps {
  lines: Adjacency[];
  fromLevel?: number;
  /** In words, where there is room. The grid has it in bold, and says over it what that means. */
  saysEach?: true;
}

/** Only the number and the icon, in one line. The name of the yield is heard, and copied with the table. */
const Changes = ({ lines, fromLevel, saysEach }: ChangesProps) =>
  lines.map((line, index) => {
    const icon = line.of && line.amount !== undefined ? textIcon(pictureOf(line.of)) : undefined;
    const number = line.amount !== undefined && signed(line.amount);
    return (
      <div key={index} className={styles.change}>
        {icon ? (
          <>
            {line.each && !saysEach ? <strong>{number}</strong> : number} <Icon {...icon} />
            <span className="heard"> {nameOfYield(line.of!)}</span>
          </>
        ) : (
          <GameText text={line.text} />
        )}
        {line.each && <span className={saysEach ? "muted" : "heard"}> each</span>}
        {fromLevel && <span className="muted">{fromLevelInWords(fromLevel)}</span>}
      </div>
    );
  });
