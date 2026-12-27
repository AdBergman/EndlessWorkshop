import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import styles from "./DataTable.module.css";

export interface Column<Row> {
  id: string;
  title: string;
  /** Numbers stand to the right. */
  numeric?: true;
  /** Where the table is short of room its words may take several lines, down to this width in pixels. */
  wraps?: number;
  /** It is left out where the table is narrower than this. It still sorts. */
  leavesBelow?: number;
  /** What to sort by; undefined and null are not known or do not apply. Without it the column cannot be sorted. */
  sortValue?: (row: Row) => string | number | null | undefined;
  cell: (row: Row) => ReactNode;
  /** The words for a value that the game file does not say. Neighbours with the same words share one cell. */
  unknown?: (row: Row) => string | undefined;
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
  /** Under the head when there are no rows. */
  empty: ReactNode;
}

export function DataTable<Row>(props: DataTableProps<Row>) {
  const { label, rows, rowKey, sorting, onSort, openKey, pickedKeys, compact, empty } = props;
  const openRow = useRef<HTMLTableRowElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const columns = props.columns.filter(({ leavesBelow = 0 }) => width >= leavesBelow);

  // Somebody who follows a link to a row finds it in view.
  useEffect(() => {
    openRow.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  return (
    <div ref={box} className={`${styles.box} ${compact ? styles.compact : ""}`}>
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
                {cellsOf(columns, row).map(({ column, unknown, span }, index) => (
                  <Cell
                    key={column.id}
                    first={index === 0}
                    colSpan={span}
                    className={classOf(column, unknown !== undefined, span)}
                    style={{ minWidth: column.wraps }}
                  >
                    {unknown ? <span className="muted">{unknown}</span> : column.cell(row)}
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

/** The room inside an element, without its scrollbar. */
function useWidth(element: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(Infinity);
  useLayoutEffect(() => {
    // jsdom draws nothing, so it has no widths.
    if (!element.current || !window.ResizeObserver) return;
    const measure = () => setWidth(element.current?.clientWidth ?? Infinity);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

/** The cells of a row. Neighbours that say the same about not being known are one cell. */
function cellsOf<Row>(columns: Column<Row>[], row: Row) {
  const cells: { column: Column<Row>; unknown?: string; span: number }[] = [];
  for (const column of columns) {
    const unknown = column.unknown?.(row);
    const last = cells.at(-1);
    if (last && unknown && last.unknown === unknown) last.span += 1;
    else cells.push({ column, unknown, span: 1 });
  }
  return cells;
}

function classOf<Row>({ numeric, wraps }: Column<Row>, isUnknown: boolean, span: number): string {
  const classes = [span > 1 ? styles.shared : numeric && styles.numeric, isUnknown && styles.unknown, wraps && styles.wraps];
  return classes.filter(Boolean).join(" ");
}

interface CellProps {
  /** The first cell names its row, for a reader who hears the table. */
  first: boolean;
  colSpan?: number;
  className?: string;
  style?: CSSProperties;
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
  // The arrow of the others shows where a click leads, while somebody points at them.
  const down = sorting?.column === column.id ? sorting.down : undefined;
  return (
    <th className={className} aria-sort={down === undefined ? undefined : down ? "descending" : "ascending"}>
      <button onClick={() => onSort(column.id)}>
        {column.title} <span aria-hidden="true">{down ? "↓" : "↑"}</span>
      </button>
    </th>
  );
}

interface NameCellProps {
  name: string;
  /** Who it belongs to, for the label of the box: several things can have one name. */
  of?: string;
  icon?: string;
  /** What the icon means. */
  iconName?: string;
  picked: boolean;
  /** Undefined when no more can be picked. */
  onPick?: () => void;
  onOpen: () => void;
}

/** The first cell of a row: a box for comparing, the icon, and the name that opens the details. */
export function NameCell({ name, of = "", icon, iconName = "", picked, onPick, onOpen }: NameCellProps) {
  return (
    <div className={styles.name}>
      <input
        type="checkbox"
        aria-label={`Compare ${name} ${of}`.trim()}
        checked={picked}
        disabled={!onPick}
        onChange={onPick}
      />
      {icon && <img src={icon} alt={iconName} title={iconName} />}
      <button onClick={onOpen}>{name}</button>
    </div>
  );
}
