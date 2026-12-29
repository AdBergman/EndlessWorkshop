import type { EffectRow } from "@/game/codexTypes";
import type { Column } from "@/parts/DataTable";
import { RowName } from "@/parts/RowName";
import { thingIcon } from "../thingIcon";
import { WhatItDoes } from "./WhatItDoes";
import { underName, whoInWords } from "./effectList";
import styles from "./EffectsPage.module.css";

export const effectColumns = (onOpen: (row: EffectRow) => void): Column<EffectRow>[] => [
  {
    id: "name",
    title: "Name",
    wraps: 210,
    cell: (row) => {
      const src = thingIcon(row.ref.key);
      return <RowName name={row.ref.name} icon={src ? { src } : undefined} note={underName(row)} onOpen={() => onOpen(row)} />;
    },
  },
  { id: "does", title: "Effect", className: styles.does, place: "text", wraps: 300, cell: (row) => <WhatItDoes row={row} /> },
  {
    id: "who",
    title: "Source",
    place: "text",
    wraps: 150,
    cell: (row) => whoInWords(row).map((words) => <div key={words}>{words}</div>),
    unknown: (row) => (whoInWords(row).length === 0 ? "Not known" : undefined),
  },
];
