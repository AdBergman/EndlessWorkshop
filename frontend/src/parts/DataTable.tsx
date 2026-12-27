import { useEffect, useRef, type ReactNode } from "react";
import styles from "./DataTable.module.css";

export interface Column<Row> {
  id: string;
  title: string;
  /** Numbers stand to the right. */
  numeric?: true;
  /** Long words may take two lines where the table is short of room. */
  wraps?: true;
  /** What to sort by; undefined and null are not known or do not apply. Without it the column cannot be sorted. */
  sortValue?: (row: Row) => string | number | null | undefined;
  cell: (row: Row) => ReactNode;
}

export interface Sorting {
  column: string;
  down: boolean;
}

interface DataTableProps<Row> {
  label: string;
  /** The first column stays in view when the table is scrolled sideways. */
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  sorting?: Sorting;
  onSort: (column: string) => void;
  /** The row whose details are open. */
  openKey?: string;
  pickedKeys: string[];
  compact: boolean;
  /** Leaves out what a narrower table has no room for. */
  narrow: boolean;
  /** Under the head when there are no rows. */
  empty: ReactNode;
}

export function DataTable<Row>(props: DataTableProps<Row>) {
  const { label, columns, rows, rowKey, sorting, onSort, openKey, pickedKeys, compact, narrow, empty } = props;
  const openRow = useRef<HTMLTableRowElement>(null);

  // Somebody who follows a link to a row finds it in view.
  useEffect(() => {
    openRow.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  return (
    <div className={`${styles.box} ${compact ? styles.compact : ""} ${narrow ? styles.narrow : ""}`}>
      <table aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => (
              <Heading key={column.id} column={column} sorting={sorting} onSort={onSort} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const key = rowKey(row);
            const isOpen = key === openKey;
            return (
              <tr
                key={key}
                ref={isOpen ? openRow : undefined}
                className={isOpen ? styles.open : pickedKeys.includes(key) ? styles.picked : undefined}
              >
                {columns.map((column, index) => (
                  <Cell
                    key={column.id}
                    first={index === 0}
                    className={column.numeric ? styles.numeric : column.wraps && styles.wraps}
                  >
                    {column.cell(row)}
                  </Cell>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <div className={styles.empty}>{empty}</div>}
    </div>
  );
}

interface CellProps {
  /** The first cell names its row, for a reader who hears the table. */
  first: boolean;
  className?: string;
  children: ReactNode;
}

export function Cell({ first, ...rest }: CellProps) {
  return first ? <th scope="row" {...rest} /> : <td {...rest} />;
}

interface HeadingProps<Row> {
  column: Column<Row>;
  sorting?: Sorting;
  onSort: (column: string) => void;
}

function Heading<Row>({ column, sorting, onSort }: HeadingProps<Row>) {
  const className = column.numeric && styles.numeric;
  if (!column.sortValue) return <th className={className}>{column.title}</th>;
  const down = sorting?.column === column.id ? sorting.down : undefined;
  return (
    <th className={className} aria-sort={down === undefined ? undefined : down ? "descending" : "ascending"}>
      <button onClick={() => onSort(column.id)}>
        {column.title} <span aria-hidden="true">{down === undefined ? "↕" : down ? "↓" : "↑"}</span>
      </button>
    </th>
  );
}

interface NameCellProps {
  name: string;
  /** Who it belongs to, for the label of the box: several things can have one name. */
  of?: string;
  icon?: string;
  picked: boolean;
  /** Undefined when no more can be picked. */
  onPick?: () => void;
  onOpen: () => void;
}

/** The first cell of a row: a box for comparing, the icon, and the name that opens the details. */
export function NameCell({ name, of = "", icon, picked, onPick, onOpen }: NameCellProps) {
  return (
    <div className={styles.name}>
      <input
        type="checkbox"
        aria-label={`Compare ${name} ${of}`.trim()}
        checked={picked}
        disabled={!onPick}
        onChange={onPick}
      />
      {icon && <img src={icon} alt="" />}
      <button onClick={onOpen}>{name}</button>
    </div>
  );
}
