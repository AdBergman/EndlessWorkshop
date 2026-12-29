import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import { headingId } from "./groupPlace";
import { CopyButton } from "./CopyButton";
import { Hint } from "./Hint";
import { inRem, letterScale } from "./inRem";
import { Key } from "./Key";
import { RowIsOpen } from "./RowButton";
import { nextSort } from "./sorted";
import { RowSays, StandsAlone } from "./standsAlone";
import { TitleIsUnseen } from "./titleIsUnseen";
import { useHeldRow } from "./useHeldRow";
import { useListPlace } from "./useListPlace";
import { phone, useMedia } from "./useMedia";
import { useShowsKeys } from "./useShowsKeys";
import { walkNames } from "./walkNames";
import styles from "./DataTable.module.css";

export interface Column<Row> {
  id: string;
  title: string;
  /** Stands in place of the title where the table is narrow. A screen reader still says the title. */
  short?: string;
  /** So wide the table has to be for the whole title. */
  shortBelow?: number;
  /** Behind the title, where there is room: "+15%" for what everything below has gained. */
  gained?: string;
  /** Another button in the head, beside the title. */
  beside?: ReactNode;
  /** What has to be known to read the column. It shows on pointing at the title. */
  hint?: ReactNode;
  /** Numbers stand to the right. */
  numeric?: true;
  /** For what only one page has. */
  className?: string;
  /** Where the table is short of room its words may take several lines, down to this width in pixels. */
  wraps?: number;
  /** It is left out where the table is narrower than this, but not on a phone where it has a place. It still sorts. */
  leavesBelow?: number;
  /** The id of the column that says it too where it is left out: under its own words. What its title says goes into WithoutTitle. */
  foldsInto?: string;
  /**
   * Where it stands on a phone. There a row is no line of columns but a small block: the first column and those at the
   * "top", under them the "values" side by side, under them the "text", whose title is only heard. Without a place it is left out.
   * A "text" also makes the rows of a wide table several lines high: its values stand at the top, with a line between the rows.
   * Where no column has a place, the table stays one, and leavesBelow says what a phone has.
   */
  place?: "top" | "value" | "text";
  /** On a phone its value says itself what it is, "Might 4", and the head does not. So the page has another way to sort by it. */
  isNamed?: true;
  /** How much of the line of values it takes, against the others. */
  share?: number;
  /** A number that is better when it is low, such as a price: the first press on its title shows the lowest. */
  lowestFirst?: true;
  /** What to sort by; undefined and null are not known or do not apply. Without it the column cannot be sorted. */
  sortValue?: (row: Row) => string | number | null | undefined;
  cell: (row: Row) => ReactNode;
  /** The words for a value that the game file does not say. Neighbours with the same words share one cell. */
  unknown?: (row: Row) => string | undefined;
  /** The id of the column behind it whose room it takes as well, because that one has nothing to say of the row. */
  takesOver?: (row: Row) => string | undefined;
}

export interface Sorting {
  column: string;
  down: boolean;
}

/** Rows that stand together under a heading of their own. */
export interface RowGroup<Row> {
  /** Also its place in an address, "#era-2". */
  id: string;
  /** Without one its rows only stand before those of the other groups. */
  heading?: ReactNode;
  /** A line of its own under the heading. It goes away with the rows, while the heading stays in view. */
  under?: ReactNode;
  rows: Row[];
}

interface DataTableProps<Row> {
  label: string;
  /** The first column stays in view when the table is scrolled sideways. */
  columns: Column<Row>[];
  rows: Row[];
  /** The same rows in groups. One without rows is only its heading. */
  groups?: RowGroup<Row>[];
  /** The game's own key of what a row is about. */
  rowKey: (row: Row) => string;
  /** The page has the switch for them: TakeAlong. Not for rows that are nothing of the game, such as the empires of a match. */
  hasKeys?: true;
  /** So wide the table has to be for a column of keys. Else each stands under its name. */
  roomForKeys?: number;
  rowClass?: (row: Row) => string | undefined;
  sorting?: Sorting;
  /** Told what the address says of the new sorting. */
  onSort?: (sort: string) => void;
  /** The titles of the columns are only heard, because every value says itself what it is. */
  hideTitles?: boolean;
  /** The row whose details are open. */
  openKey?: string;
  /** Its details, under it. Those of something that is not in the table stand above the rows. */
  opened?: ReactNode;
  pickedKeys?: string[];
  /** Under the head when there are no rows. */
  empty: ReactNode;
}

export function DataTable<Row>(props: DataTableProps<Row>) {
  const { label, rows, groups, rowKey, hasKeys, rowClass, sorting, onSort, hideTitles, openKey, opened, pickedKeys = [], empty } = props;
  const { roomForKeys = 1080 } = props;
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const isTooWide = useIsTooWide(box);
  const hold = useHeldRow(openKey);
  useListPlace(box, width !== undefined);
  const isBlocks = useMedia(phone) && props.columns.some(({ place }) => place);
  const [showsKeys] = useShowsKeys();
  const [first, ...others] = props.columns;
  // A phone leaves the keys to the opened rows.
  const keys = showsKeys && hasKeys && (width === undefined || width > 640) ? [keyColumn(rowKey, first.id, roomForKeys)] : [];
  const stands = ({ leavesBelow = 0, place }: Column<Row>) => width === undefined || width >= leavesBelow || (isBlocks && place !== undefined);
  const columns = [first, ...keys, ...others].filter(stands);
  const folded = [...others, ...keys].filter((column) => !stands(column));
  const said = new Set([...columns, ...folded.filter(({ foldsInto }) => foldsInto)].map(({ id }) => id));

  const rowOf = (row: Row) => {
    const key = rowKey(row);
    const isOpen = key === openKey;
    const cells = cellsOf(columns, row);
    // As a block such a row says all of its values in one line of words.
    const isOneLine = isBlocks && cells.some(({ column, span }) => column.place === "value" && span > 1);
    return (
      <Fragment key={key}>
        <tr
          role="row"
          data-key={key}
          aria-current={isOpen || undefined}
          className={[isOpen && styles.open, pickedKeys.includes(key) && styles.picked, rowClass?.(row)].filter(Boolean).join(" ")}
          onClick={pressName}
        >
          <RowIsOpen value={isOpen}>
            {cells.map(({ column, unknown, span }, index) => (
              <Cell
                key={column.id}
                first={index === 0}
                colSpan={span}
                className={`${classOf(column, index === 0, unknown !== undefined, span)} ${isOneLine && unknown && span === 1 ? "heard" : ""}`}
                style={styleOf(column)}
                data-title={column.title}
              >
                {unknown ? (
                  <span className="muted">{unknown}</span>
                ) : isBlocks && (hideTitles || column.place === "text") ? (
                  <TitleIsUnseen value>{column.cell(row)}</TitleIsUnseen>
                ) : (
                  column.cell(row)
                )}
                {folded.map(
                  ({ id, foldsInto, cell }) =>
                    foldsInto === column.id && (
                      <div key={id} data-folded={id}>
                        <TitleIsUnseen value>{cell(row)}</TitleIsUnseen>
                      </div>
                    ),
                )}
              </Cell>
            ))}
          </RowIsOpen>
        </tr>
        {isOpen && opened && (
          // With a name of its own, or a screen reader would take every word of the details for it.
          <tr role="row" aria-label="Details" className={styles.details}>
            <td role="cell" colSpan={columns.length}>
              <RowSays value={said}>{opened}</RowSays>
            </td>
          </tr>
        )}
      </Fragment>
    );
  };
  const isInTable = openKey !== undefined && (groups ?? [{ rows }]).some((group) => group.rows.some((row) => rowKey(row) === openKey));

  const allShares = columns.reduce((sum, column) => sum + shareOf(column), 0);
  // The roles are written out because a table that is laid out as blocks loses its own.
  return (
    <div
      ref={box}
      className={`${styles.box} ${isBlocks ? styles.blocks : styles.table} ${isTooWide ? styles.tooWide : ""}`}
      data-keys={columns.some(({ id }) => id === keyId) || undefined}
      onKeyDown={walkNames}
      onClickCapture={({ target }) => hold(target as Element)}
    >
      {!isInTable && opened && (
        <div className={styles.outside}>
          <StandsAlone value>{opened}</StandsAlone>
        </div>
      )}
      <table role="table" aria-label={label} style={{ "--all-shares": allShares } as CSSProperties}>
        <thead role="rowgroup" className={hideTitles ? "heard" : undefined}>
          <tr role="row">
            {columns.map((column, index) => (
              <Heading
                key={column.id}
                first={index === 0}
                column={column}
                // Or the head would take more lines than a row. The words say themselves what they are, and so do values with their names.
                isOnlyHeard={isBlocks && (column.place === "text" || column.isNamed === true)}
                isShort={column.short !== undefined && width !== undefined && width <= (column.shortBelow ?? 1160)}
                sorting={sorting}
                onSort={onSort}
              />
            ))}
          </tr>
        </thead>
        {groups ? (
          groups.map(({ id, heading, under, rows }) => (
            <tbody key={id} role="rowgroup">
              {heading && (
                <tr role="row" className={styles.group}>
                  <th id={headingId(id)} role="rowheader" scope="rowgroup" colSpan={columns.length} tabIndex={-1}>
                    {heading}
                  </th>
                </tr>
              )}
              {under && (
                <tr role="row" className={`${styles.group} ${styles.under}`}>
                  <td role="cell" colSpan={columns.length}>
                    {under}
                  </td>
                </tr>
              )}
              {rows.map(rowOf)}
            </tbody>
          ))
        ) : (
          <tbody role="rowgroup">{rows.map(rowOf)}</tbody>
        )}
      </table>
      {rows.length === 0 && <div className={styles.empty}>{empty}</div>}
    </div>
  );
}

const keyId = "key";

/** For who makes mods. A press copies the key. */
const keyColumn = <Row,>(rowKey: (row: Row) => string, name: string, roomForKeys: number): Column<Row> => ({
  id: keyId,
  title: "Key",
  wraps: 120,
  leavesBelow: roomForKeys,
  foldsInto: name,
  cell: (row) => (
    <CopyButton className={styles.key} text={() => rowKey(row)}>
      <Key of={rowKey(row)} />
    </CopyButton>
  ),
});

/** A press anywhere on a row opens it, unless it is meant for something in the row, or marks words to copy. */
function pressName({ target, currentTarget }: MouseEvent<HTMLElement>) {
  if ((target as Element).closest("a, button, input, label, summary") || !(getSelection()?.isCollapsed ?? true)) return;
  currentTarget.querySelector<HTMLElement>("[data-opens]")?.click();
}

/** Only a table without room for its columns has a scroll area of its own. The head of every other one stays in view while the page scrolls. */
function useIsTooWide(box: RefObject<HTMLElement | null>): boolean {
  const [isTooWide, setTooWide] = useState(false);
  useLayoutEffect(() => {
    const table = box.current?.querySelector("table");
    if (table) setTooWide(table.offsetWidth > box.current!.clientWidth + 1);
  });
  return isTooWide;
}

/** The room inside an element, in px at the usual size of the letters. Undefined until it is measured, which is before anybody sees it. */
function useWidth(element: RefObject<HTMLElement | null>): number | undefined {
  // jsdom draws nothing, so it has no widths.
  const [width, setWidth] = useState(window.ResizeObserver ? undefined : Infinity);
  useLayoutEffect(() => {
    if (!element.current || !window.ResizeObserver) return;
    const measure = () => setWidth((element.current?.clientWidth ?? Infinity) / letterScale());
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

/** The cells of a row. Neighbours that say the same about not being known are one cell, and one can take the room of the next. */
function cellsOf<Row>(columns: Column<Row>[], row: Row) {
  const cells: { column: Column<Row>; unknown?: string; span: number }[] = [];
  for (const column of columns) {
    const unknown = column.unknown?.(row);
    const last = cells.at(-1);
    if (last && ((unknown && last.unknown === unknown) || last.column.takesOver?.(row) === column.id)) last.span += 1;
    else cells.push({ column, unknown, span: 1 });
  }
  return cells;
}

function classOf<Row>({ numeric, wraps, place, isNamed, className }: Column<Row>, first: boolean, isUnknown = false, span = 1): string {
  const classes = [
    first ? styles.first : styles[place ?? "wide"],
    isUnknown && span > 1 ? styles.shared : numeric && styles.numeric,
    isUnknown && styles.unknown,
    wraps && styles.wraps,
    isNamed && styles.named,
    className,
  ];
  return classes.filter(Boolean).join(" ");
}

const shareOf = <Row,>({ place, share = 1 }: Column<Row>) => (place === "value" ? share : 0);

const styleOf = <Row,>(column: Column<Row>) =>
  ({ "--wraps": column.wraps && inRem(column.wraps), "--share": shareOf(column) }) as CSSProperties;

interface CellProps {
  /** The first cell names its row, for a reader who hears the table. */
  first: boolean;
  colSpan?: number;
  className?: string;
  style?: CSSProperties;
  /** Its heading, for a phone where it does not stand under it. */
  "data-title"?: string;
  children: ReactNode;
}

export function Cell({ first, colSpan, ...rest }: CellProps) {
  if (first) return <th role="rowheader" scope="row" {...rest} />;
  return <td role="cell" colSpan={colSpan} aria-colspan={colSpan === 1 ? undefined : colSpan} {...rest} />;
}

interface HeadingProps<Row> {
  first: boolean;
  column: Column<Row>;
  isOnlyHeard: boolean;
  /** Only its short title is seen. */
  isShort: boolean;
  sorting?: Sorting;
  onSort?: (sort: string) => void;
}

function Heading<Row>({ first, column, isOnlyHeard, isShort, sorting, onSort }: HeadingProps<Row>) {
  const className = `${classOf(column, first)} ${isOnlyHeard ? "heard" : ""}`;
  const place = { role: "columnheader", className, style: styleOf(column) };
  const { title, short, gained, beside, hint = isShort ? title : undefined } = column;
  const words = isShort ? (
    <>
      <b className="heard">{title}</b>
      <b aria-hidden="true">{short}</b>
    </>
  ) : (
    <>
      {title}
      {gained && (
        <>
          {" "}
          <b className={styles.gained}>{gained}</b>
        </>
      )}
    </>
  );
  if (!column.sortValue) return <th {...place}>{hint ? <Hint content={hint}>{words}</Hint> : words}</th>;
  const down = sorting?.column === column.id ? sorting.down : undefined;
  const button = <button onClick={() => onSort?.(nextSort(column, sorting))}>{words}</button>;
  return (
    <th {...place} aria-sort={down === undefined ? undefined : down ? "descending" : "ascending"}>
      {hint ? <Hint content={hint}>{button}</Hint> : button}
      {beside}
    </th>
  );
}
