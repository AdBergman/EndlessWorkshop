import type { KindRow } from "@/game/codexTypes";
import type { EffectLine } from "@/game/types";
import type { Column } from "@/parts/DataTable";
import { Key } from "@/parts/Key";
import { RowName } from "@/parts/RowName";
import type { useEntryLink } from "../entry/useEntryLink";
import { thingIcon } from "../thingIcon";
import { WhatItDoes, WhereFrom } from "./KindCells";
import { whoseIs, withoutCouncilor } from "./kindFilters";

interface Needs {
  /** All of the list: a column that no row has a word for is left out. */
  rows: KindRow[];
  onOpen: (row: KindRow) => void;
  /** What stands over the table: sharedLines. */
  shared: EffectLine[];
  /** For a row that has nothing to open. */
  linkTo: ReturnType<typeof useEntryLink>;
  /** Found by their key alone, so it has to be seen. */
  byKey: Set<string>;
}

export function kindColumns({ rows, shared, onOpen, linkTo, byKey }: Needs): Column<KindRow>[] {
  const has = (value: (row: KindRow) => unknown) => rows.some((row) => value(row) !== undefined);
  const isPlain = !rows.some(({ ref }) => iconOf(ref.key));
  const columns: (Column<KindRow> | false)[] = [
    {
      id: "name",
      title: "Name",
      sortValue: ({ ref }) => ref.name,
      wraps: 165,
      cell: (row) => (
        <RowName
          name={row.ref.name}
          icon={iconOf(row.ref.key)}
          isPlain={isPlain}
          note={byKey.has(row.ref.key) && <Key of={row.ref.key} />}
          onOpen={() => onOpen(row)}
          link={row.saysAll && linkTo(row.ref)}
        />
      ),
    },
    has(({ points }) => points) && {
      id: "points",
      title: "Points",
      hint: "Cost in a custom faction. Without a number it is not available there.",
      numeric: true,
      lowestFirst: true,
      place: "top",
      sortValue: ({ points }) => points,
      cell: ({ points }) => (points === undefined ? "" : `${points}`.replace("-", "−")),
    },
    has(({ era }) => era) && { id: "era", title: "Era", numeric: true, lowestFirst: true, place: "top", sortValue: ({ era }) => era, cell: ({ era }) => era },
    has(({ councilor }) => councilor) && {
      id: "councilor",
      title: "Councilor",
      place: "top",
      sortValue: ({ councilor }) => councilor,
      cell: ({ councilor }) => councilor && withoutCouncilor(councilor),
    },
    has(({ turns }) => turns) && {
      id: "turns",
      title: "Turns",
      hint: "How long this opinion lasts.",
      numeric: true,
      place: "top",
      sortValue: ({ turns }) => turns,
      cell: ({ turns }) => turns,
    },
    { id: "does", title: "Effect", place: "text", wraps: 235, cell: (row) => <WhatItDoes {...row} shared={shared} /> },
    has((row) => whoseIs(row)[0] ?? row.from ?? row.origin) && {
      id: "from",
      title: "Source",
      place: "text",
      wraps: 185,
      sortValue: (row) => (whoseIs(row)[0] ?? row.from?.[0])?.name,
      cell: (row) => <WhereFrom {...row} />,
      // Its details say what the game's files have, and what not.
      unknown: (row) => (row.origin && whoseIs(row).length === 0 && !row.from ? "Not known" : undefined),
    },
  ];
  return columns.filter((column) => column !== false);
}

function iconOf(key: string) {
  const src = thingIcon(key);
  return src ? { src } : undefined;
}
