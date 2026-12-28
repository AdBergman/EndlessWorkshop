import type { Column, Sorting } from "./DataTable";

const words = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** The rows in the wanted order. What is not known or does not apply is last in both directions. */
export function sorted<Row>(rows: Row[], columns: Column<Row>[], sorting: Sorting | undefined): Row[] {
  const valueOf = columns.find((column) => column.id === sorting?.column)?.sortValue;
  if (!sorting || !valueOf) return rows;
  const direction = sorting.down ? -1 : 1;
  return rows.toSorted((left, right) => {
    const a = valueOf(left) ?? null;
    const b = valueOf(right) ?? null;
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    const order = typeof a === "number" && typeof b === "number" ? a - b : words.compare(String(a), String(b));
    return direction * order;
  });
}

/** The first press on the title of a number shows who has the most, on a price who needs the least. Words begin with A. */
export const beginsDown = ({ numeric, lowestFirst }: Pick<Column<never>, "numeric" | "lowestFirst">) => numeric === true && !lowestFirst;

/** What the address says after a press on the title of a column. A second press turns the list around. */
export function nextSort(column: Pick<Column<never>, "id" | "numeric" | "lowestFirst">, sorting: Sorting | undefined): string {
  const down = sorting?.column === column.id ? !sorting.down : beginsDown(column);
  return down ? `-${column.id}` : column.id;
}

/** The sorting of an address: `health` is upwards, `-health` is downwards. */
export function sortingFrom(value: string | null): Sorting | undefined {
  if (!value) return undefined;
  return value.startsWith("-") ? { column: value.slice(1), down: true } : { column: value, down: false };
}
